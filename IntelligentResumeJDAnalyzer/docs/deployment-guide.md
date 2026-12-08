# Production Deployment Guide — Intelligent Resume & JD Analyzer

## 1. Prerequisites
- **Server OS**: Linux (Ubuntu 22.04 LTS / Debian 12 / RHEL 9) or Windows Server 2022
- **Java Runtime**: JDK 17+ or OpenJDK 21 LTS
- **Node.js**: Node 20 LTS or Node 22 LTS
- **Database Engine**: MySQL Server 8.0+
- **Reverse Proxy**: Nginx 1.24+ or Apache 2.4+
- **Security**: Valid SSL/TLS Certificates (Let's Encrypt / Certbot)

---

## 2. Database Provisioning (MySQL 8.0)

1. Connect to MySQL with administrative privileges:
   ```bash
   mysql -u root -p
   ```
2. Create dedicated production database and user:
   ```sql
   CREATE DATABASE intelligent_resume_prod 
     CHARACTER SET utf8mb4 
     COLLATE utf8mb4_unicode_ci;

   CREATE USER 'resume_prod_user'@'localhost' IDENTIFIED BY 'STRONG_COMPLEX_PASSWORD_HERE';
   GRANT ALL PRIVILEGES ON intelligent_resume_prod.* TO 'resume_prod_user'@'localhost';
   FLUSH PRIVILEGES;
   ```
3. Initialize the schema:
   ```bash
   mysql -u resume_prod_user -p intelligent_resume_prod < database/schema.sql
   ```

---

## 3. Backend Deployment (Spring Boot Production JAR)

### 3.1 Build the Production Executable JAR
On the build machine or CI/CD runner:
```bash
cd backend
mvn clean package -DskipTests
```
The production archive is generated at: `backend/target/intelligentresume-1.0.0-SNAPSHOT.jar`.

### 3.2 Systemd Service Configuration (Linux)
1. Copy the JAR to the deployment directory:
   ```bash
   sudo mkdir -p /var/app/intelligentresume
   sudo cp target/intelligentresume-1.0.0-SNAPSHOT.jar /var/app/intelligentresume/app.jar
   sudo chown -R appuser:appuser /var/app/intelligentresume
   ```
2. Create an environment configuration file `/var/app/intelligentresume/.env`:
   ```env
   SPRING_PROFILES_ACTIVE=prod
   SERVER_PORT=8080
   DB_URL=jdbc:mysql://localhost:3306/intelligent_resume_prod?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
   DB_USERNAME=resume_prod_user
   DB_PASSWORD=STRONG_COMPLEX_PASSWORD_HERE
   JWT_SECRET=SECURE_256_BIT_HEX_SECRET_KEY_HERE
   JWT_EXPIRATION_MS=86400000
   CORS_ALLOWED_ORIGINS=https://resume-analyzer.yourdomain.com
   RESUME_UPLOAD_DIR=/var/app/intelligentresume/uploads
   AI_ENABLED=false
   ```
3. Create systemd unit `/etc/systemd/system/intelligentresume.service`:
   ```ini
   [Unit]
   Description=Intelligent Resume Analyzer Backend Service
   After=syslog.target network.target mysql.service

   [Service]
   Type=simple
   User=appuser
   Group=appuser
   WorkingDirectory=/var/app/intelligentresume
   EnvironmentFile=/var/app/intelligentresume/.env
   ExecStart=/usr/bin/java -jar -Dspring.profiles.active=prod app.jar
   Restart=always
   RestartSec=10

   [Install]
   WantedBy=multi-user.target
   ```
4. Start and enable the service:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable intelligentresume
   sudo systemctl start intelligentresume
   ```

---

## 4. Frontend Deployment (React Production Build)

### 4.1 Build Static Assets
1. Configure production environment variable in `frontend/.env.production`:
   ```env
   VITE_API_BASE_URL=https://api.yourdomain.com/api
   ```
2. Build the optimized production bundle:
   ```bash
   cd frontend
   npm ci
   npm run build
   ```
3. Optimized distribution files are generated in `frontend/dist/`.

### 4.2 Nginx Web Server Configuration
1. Deploy `dist/` to `/var/www/intelligentresume`:
   ```bash
   sudo cp -r dist/* /var/www/intelligentresume/
   ```
2. Create Nginx site configuration `/etc/nginx/sites-available/intelligentresume`:
   ```nginx
   server {
       listen 80;
       server_name resume-analyzer.yourdomain.com;
       return 301 https://$host$request_uri;
   }

   server {
       listen 443 ssl http2;
       server_name resume-analyzer.yourdomain.com;

       ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

       root /var/www/intelligentresume;
       index index.html;

       # Frontend SPA Client-Side Routing
       location / {
           try_files $uri $uri/ /index.html;
       }

       # Backend Reverse Proxy
       location /api/ {
           proxy_pass http://127.0.0.1:8080/api/;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           client_max_body_size 12M;
       }
   }
   ```
3. Test and reload Nginx:
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```
