
import pg from 'pg';
const { Client } = pg;

async function main() {
    const client = new Client({
        connectionString: 'postgres://postgres:postgres@localhost:5432/postgres',
    });

    try {
        await client.connect();
        console.log('Connected to postgres database');

        const res = await client.query("SELECT 1 FROM pg_database WHERE datname = 'chatbot_flow_builder'");
        if (res.rowCount === 0) {
            console.log('Creating database chatbot_flow_builder...');
            await client.query('CREATE DATABASE chatbot_flow_builder');
            console.log('Database created successfully');
        } else {
            console.log('Database chatbot_flow_builder already exists');
        }
    } catch (err: any) {
        console.error('Error creating database:', err);
        process.exit(1);
    } finally {
        await client.end();
    }
}

main();
