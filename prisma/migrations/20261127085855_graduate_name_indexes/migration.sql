-- CreateIndex
CREATE INDEX "Graduate_lastName_firstName_idx" ON "Graduate"("lastName", "firstName");

-- CreateIndex
CREATE INDEX "Graduate_departmentId_lastName_firstName_idx" ON "Graduate"("departmentId", "lastName", "firstName");
