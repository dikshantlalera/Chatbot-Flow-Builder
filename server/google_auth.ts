
import type { Express, Request, Response } from "express";
import { storage } from "./storage";

// Environment variables should be set in .env
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "YOUR_CLIENT_ID";
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "YOUR_CLIENT_SECRET";
// Dynamic redirect URI based on host
const REDIRECT_PATH = "/api/auth/google/callback";

export function registerGoogleRoutes(app: Express) {

  // 1. Initiate Auth: Redirect to Google
  app.get("/api/auth/google", (req: Request, res: Response) => {
    const redirectUri = `${req.protocol}://${req.get('host')}${REDIRECT_PATH}`;

    const scopes = [
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/spreadsheets",
      "https://www.googleapis.com/auth/drive.readonly"
    ];

    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.append("client_id", CLIENT_ID);
    url.searchParams.append("redirect_uri", redirectUri);
    url.searchParams.append("response_type", "code");
    url.searchParams.append("scope", scopes.join(" "));
    url.searchParams.append("access_type", "offline"); // Crucial for refresh_token
    url.searchParams.append("prompt", "consent"); // Force consent to get refresh_token every time (for dev)

    res.redirect(url.toString());
  });

  // 2. Callback: Exchange code for tokens
  app.get("/api/auth/google/callback", async (req: Request, res: Response) => {
    const code = req.query.code as string;
    const error = req.query.error as string;

    if (error) {
      return res.status(400).send(`Google Auth Error: ${error}`);
    }

    if (!code) {
      return res.status(400).send("No code provided");
    }

    try {
      const redirectUri = `${req.protocol}://${req.get('host')}${REDIRECT_PATH}`;

      // Exchange code for tokens
      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });

      const tokens = await tokenResponse.json();

      if (!tokenResponse.ok) {
        throw new Error(tokens.error_description || "Failed to exchange token");
      }

      // Get User Info
      const userResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });

      const userData = await userResponse.json();

      if (!userResponse.ok) {
        throw new Error("Failed to fetch user info");
      }

      // Store in DB
      const account = await storage.createOrUpdateGoogleAccount({
        email: userData.email,
        name: userData.name,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token, // May be undefined if not first time or no prompt=consent
        scope: tokens.scope,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      });

      // Send a script to close the popup and notify parent
      const html = `
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ 
                  type: 'GOOGLE_AUTH_SUCCESS', 
                  user: { 
                    email: '${userData.email}', 
                    name: '${userData.name.replace(/'/g, "\\'")}' 
                  } 
                }, '*');
                window.close();
              } else {
                document.body.innerText = "Authentication successful. You can close this window.";
              }
            </script>
          </body>
        </html>
      `;
      res.send(html);

    } catch (err: any) {
      console.error("Google Auth Backend Error:", err);
      res.status(500).send(`Authentication Failed: ${err.message}`);
    }
  });

  // 3. List Sheets (Proxy to Google API)
  app.get("/api/google/sheets", async (req: Request, res: Response) => {
    // In a real app, we should pass the email or some session ID to look up the token.
    // For this simple demo, we'll grab the MOST RECENTLY updated account. 
    // This is a simplification.

    // NOTE: This logic needs improving for multi-user.
    // We'll trust the query param 'email' if provided, else fail.
    const email = req.query.email as string;

    if (!email) {
      // Mock response if no email provided (legacy demo behavior)
      return res.json({
        sheets: [
          { id: "sheet_1", name: "Leads 2024 (Demo)" },
          { id: "sheet_2", name: "Customer Feedback (Demo)" }
        ]
      });
    }

    const account = await storage.getGoogleAccount(email);
    if (!account) {
      return res.status(404).json({ message: "Account not connected" });
    }

    try {
      // Fetch Sheets list
      const sheetsRes = await fetch("https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.spreadsheet'", {
        headers: { Authorization: `Bearer ${account.accessToken}` }
      });

      const data = await sheetsRes.json();

      if (!sheetsRes.ok) {
        // handle token expiry -> refresh logic would go here
        throw new Error(data.error?.message || "Failed to fetch sheets");
      }

      const sheets = data.files.map((f: any) => ({ id: f.id, name: f.name }));
      res.json({ sheets });

    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // 4. Get Worksheets (Tabs)
  app.get("/api/google/sheets/:id/worksheets", async (req: Request, res: Response) => {
    const email = req.query.email as string;
    const spreadsheetId = req.params.id;

    if (!email) return res.status(400).json({ message: "Email required" });

    const account = await storage.getGoogleAccount(email);
    if (!account) return res.status(404).json({ message: "Account not connected" });

    try {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${account.accessToken}` }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Failed to fetch worksheets");

      const worksheets = data.sheets.map((s: any) => ({
        title: s.properties.title,
        id: s.properties.sheetId
      }));

      res.json({ worksheets });

    } catch (err: any) {
      console.error("Fetch Worksheets Error:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // 5. Get Sheet Headers
  app.get("/api/google/sheets/:id/headers", async (req: Request, res: Response) => {
    const email = req.query.email as string;
    const spreadsheetId = req.params.id;
    const sheetName = req.query.sheetName as string || "Sheet1";

    if (!email) return res.status(400).json({ message: "Email required" });

    const account = await storage.getGoogleAccount(email);
    if (!account) return res.status(404).json({ message: "Account not connected" });

    try {
      // Fetch values from first row (!1:1)
      const range = `${sheetName}!1:1`;
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`;

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${account.accessToken}` }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to fetch headers");
      }

      const headers = data.values?.[0] || [];
      res.json({ headers });

    } catch (err: any) {
      console.error("Fetch Headers Error:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // 5. Test Action (Append/Update)
  app.post("/api/google/sheets/test", async (req: Request, res: Response) => {
    const { email, spreadsheetId, sheetName = "Sheet1", action, mapping, lookupColumn, lookupValue, preventDuplicates } = req.body;

    if (!email || !spreadsheetId) return res.status(400).json({ message: "Missing params" });

    const account = await storage.getGoogleAccount(email);
    if (!account) return res.status(404).json({ message: "Account not connected" });

    try {
      // Common: Fetch headers to map keys to indices
      const headerUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetName}!A1:Z1`;
      const headerRes = await fetch(headerUrl, { headers: { Authorization: `Bearer ${account.accessToken}` } });
      const headerData = await headerRes.json();

      if (!headerRes.ok) throw new Error(headerData.error?.message || "Failed to fetch headers");

      const headers = headerData.values?.[0] || [];

      // 0. Production Logging
      const context = req.body.context || {};
      console.log("[Google Sheets Production] Execution Context:", JSON.stringify(context, null, 2));
      console.log("[Google Sheets Production] Mapping Configuration:", JSON.stringify(mapping, null, 2));
      console.log("[Google Sheets Production] Action Type:", action);
      console.log("[Google Sheets Production] Full Request Body:", JSON.stringify(req.body, null, 2));

      // 1. Variable Resolution Helper (Regex-based, Case-sensitive)
      const resolveVariables = (str: string) => {
        if (typeof str !== 'string' || !str) return "";

        // Match {{variable_name}} pattern
        return str.replace(/\{\{([^}]+)\}\}/g, (match, varName) => {
          const name = varName.trim();
          // Case-sensitive fetch from context
          const value = context[name];

          if (value === undefined) {
            console.warn(`[Google Sheets Production] Variable not found: ${name}`);
            return "";
          }
          return value;
        });
      };

      // 2. Build Final Row Data (2D Array)
      const rowValues = headers.map((header: string) => {
        // Find mapped value for this header (case-sensitive)
        const mappingValue = mapping[header] || "";
        const resolvedValue = resolveVariables(String(mappingValue));
        return resolvedValue;
      });

      console.log("[Google Sheets Production] Final Resolved Row:", JSON.stringify(rowValues));

      // 3. Validation: Prevent sending entirely empty rows
      const isRowEmpty = rowValues.every((val: any) => val === "" || val === null || val === undefined);
      if (isRowEmpty && Object.keys(mapping).length > 0) {
        throw new Error("Variable resolution failed: The resulting row is empty. Ensure your variables are captured before this node.");
      }

      const resolvedLookupValue = resolveVariables(lookupValue || "");

      // --- INSERT ACTION ---
      if (action === 'insert') {
        const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetName}!A1:append?valueInputOption=USER_ENTERED`;

        // Duplicate Prevention Logic
        if (preventDuplicates && headers.length > 0) {
          // 1. Fetch all data to check
          const dataUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetName}!A:Z`;
          const dataRes = await fetch(dataUrl, { headers: { Authorization: `Bearer ${account.accessToken}` } });
          const allData = await dataRes.json();
          const rows = allData.values || [];

          // 2. Check for exact match
          const duplicateExists = rows.some((row: string[], rowIndex: number) => {
            const isMatch = headers.every((header: string, index: number) => {
              const headerKey = header.trim().toLowerCase();
              const rawValue = mapping[header];
              if (!rawValue) return true; // Skip columns we aren't mapping

              const resolvedValue = resolveVariables(rawValue);
              const sheetValue = row[index];
              return String(sheetValue) === String(resolvedValue);
            });
            if (isMatch) console.log(`[Google Sheets Test] Duplicate found at row ${rowIndex + 1}`);
            return isMatch;
          });

          if (duplicateExists) {
            return res.json({ success: false, message: "Duplicate row detected. Action skipped." });
          }
        }

        const response = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${account.accessToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            values: [rowValues]
          })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message);

        return res.json({
          success: true,
          updates: data.updates,
          message: "Row inserted successfully",
          debugInfo: {
            resolvedRow: rowValues,
            receivedContext: context,
            mapping: mapping
          }
        });
      }

      // --- UPDATE ACTION ---
      if (action === 'update') {
        if (!lookupColumn || !lookupValue) {
          return res.status(400).json({ message: "Lookup Column and Value required for Update action" });
        }

        // 1. Find the index of the lookup column
        const lookupColIndex = headers.indexOf(lookupColumn);
        if (lookupColIndex === -1) {
          return res.status(400).json({ message: `Lookup Column '${lookupColumn}' not found in headers` });
        }

        // 2. Fetch all data to find the row
        const dataUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetName}!A:Z`;
        const dataRes = await fetch(dataUrl, { headers: { Authorization: `Bearer ${account.accessToken}` } });
        const allData = await dataRes.json();
        const rows = allData.values || [];

        // 3. Find row index
        let rowIndex = -1;
        // Start from index 1 to skip header, or 0 if we assume headers are row 1 and data starts row 2. 
        // API ranges are 1-based. rows array is 0-based.
        // rows[0] is headers.
        for (let i = 1; i < rows.length; i++) {
          if (rows[i][lookupColIndex] === resolvedLookupValue) {
            rowIndex = i + 1; // Google Sheets 1-based index
            break;
          }
        }

        if (rowIndex === -1) {
          return res.json({ success: false, message: `Row with ${lookupColumn} = ${lookupValue} not found.` });
        }

        // 4. Update the row
        const range = `${sheetName}!A${rowIndex}`;
        const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`;

        const response = await fetch(updateUrl, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${account.accessToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            values: [rowValues]
          })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message);

        return res.json({ success: true, updatedRange: data.updatedRange, message: `Row ${rowIndex} updated successfully` });
      }

      res.json({ success: true, message: "Action simulation complete" });

    } catch (err: any) {
      console.error("Test Action Error:", err);
      res.status(500).json({ message: err.message });
    }
  });
}
