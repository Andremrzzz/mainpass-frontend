# Subir o MainPass para testes (ordem)

## 1. MySQL
```bash
sudo systemctl start mysql            # Windows: net start MySQL80 | Docker abaixo
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS mainpass CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
mysql -u root -p -e "SELECT VERSION();"   # confirma que responde
```
Docker (alternativa):
```bash
docker run -d --name mainpass-mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=mainpass mysql:8
```

## 2. Backend (Flyway roda sozinho na subida)
Confira no `application.properties` (veja `application-local.properties.exemplo`): url/usuario/senha do MySQL, `ddl-auto=validate`, Flyway habilitado, segredo JWT por variavel.
```bash
cd mainpass-backend
export DB_USER=root DB_PASSWORD=root JWT_SECRET='troque-por-um-segredo-longo-com-32+-caracteres'
mvn clean spring-boot:run              # ou: mvn clean package -DskipTests && java -jar target/*.jar
```
Verifique as migrations: `mysql -u root -p mainpass -e "SELECT version,description,success FROM flyway_schema_history;"` (esperado: V4..V11 com success=1; V10 = chat, V11 = ambiente opcional).
Erro "Validate failed" do Flyway = migration alterada/faltando; erro do Hibernate "missing column" = migration V4..V11 nao aplicada.

## 3. Frontend
```bash
cd mainpass-frontend
cp .env.example .env                   # VITE_API_URL=http://localhost:8080
npm install
npm run dev                            # depuracao (com codigo legivel) -> http://localhost:5173
npm run build && npm run preview       # build protegido -> http://localhost:4173
```
O backend precisa liberar CORS para `http://localhost:5173` e `http://localhost:4173`.
Conferir ocultacao: no navegador abra DevTools > Sources: so aparecem `assets/index-xxxx.js` minificado, sem `src/*.jsx`; `ls dist/assets` nao deve ter `.map`.

## Observacoes
- Cadastro publico cria sempre CONVIDADO. Para ter Morador/Porteiro, crie por SQL ou pela portaria com um ADMIN/OPERADOR ja existente no banco.
- Minificar nao e seguranca: o JS continua legivel por quem quiser. Autorizacao real fica no Spring (JWT + @PreAuthorize); as checagens de role no front sao so de interface.
