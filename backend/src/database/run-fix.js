const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function runFix() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 Running database fixes...');
    
    const fixPath = path.join(__dirname, 'fix-missing-tables.sql');
    const fixSQL = fs.readFileSync(fixPath, 'utf8');
    
    const statements = fixSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';';
      
      try {
        await client.query(statement);
        console.log(`✅ Fix statement ${i + 1}/${statements.length} executed`);
      } catch (error) {
        if (error.code === '42P07' || error.code === '42701' || error.code === '23505') {
          console.log(`⚠️  Statement ${i + 1} skipped (already exists)`);
        } else {
          console.error(`❌ Error in statement ${i + 1}:`, error.message);
        }
      }
    }
    
    console.log('✅ Database fixes completed!');
    
  } catch (error) {
    console.error('❌ Fix failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

runFix()
  .then(() => {
    console.log('🎉 Fix completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Fix failed:', error);
    process.exit(1);
  });