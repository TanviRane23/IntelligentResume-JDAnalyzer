const { execSync } = require('child_process');
const MYSQL_BIN = '"C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe"';
const cmd = `${MYSQL_BIN} -uroot -pTanvi@212323 intelligent_resume_analyzer -e "ALTER TABLE users MODIFY COLUMN status ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE';"`;
const out = execSync(cmd, { encoding: 'utf-8' });
console.log(out);
console.log('ALTER TABLE SUCCESSFUL');
