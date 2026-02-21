## Packages
reactflow | The core library for the node-based flow builder
@xyflow/react | The newer version of React Flow (optional, but sticking to 'reactflow' is safer if unsure, let's use 'reactflow' for stability or '@xyflow/react' if preferred. Let's stick to 'reactflow' as it's the standard request)
lucide-react | Icons for the UI
framer-motion | For smooth animations and panel transitions
zustand | State management for the flow builder
clsx | Utility for constructing className strings conditionally
tailwind-merge | Utility for merging Tailwind CSS classes
react-icons | For specific brand icons like WhatsApp

## Notes
- The app uses `reactflow` for the canvas.
- State management via `zustand`.
- Backend endpoints: `/api/flows` (CRUD), `/api/ai/generate`.
- Icons: Lucide React + React Icons (WhatsApp).
- Layout: 3-panel design (Sidebar, Palette, Canvas).
