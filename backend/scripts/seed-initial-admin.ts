import bcrypt from "bcrypt";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "../src/config/db";

const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.INITIAL_ADMIN_PASSWORD;
const documentNumber = process.env.INITIAL_ADMIN_DOCUMENT?.trim();
const firstName = process.env.INITIAL_ADMIN_NAME?.trim() || "Administrador";
const lastName = process.env.INITIAL_ADMIN_SURNAME?.trim() || "Inicial";

async function seedInitialAdmin(): Promise<void> {
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new Error("Definí INITIAL_ADMIN_EMAIL con una dirección válida.");
  }
  if (!password || password.length < 12) {
    throw new Error("Definí INITIAL_ADMIN_PASSWORD con al menos 12 caracteres.");
  }
  if (!documentNumber || documentNumber.length > 20) {
    throw new Error("Definí INITIAL_ADMIN_DOCUMENT (máximo 20 caracteres).");
  }

  const [roles] = await pool.execute<RowDataPacket[]>(
    "SELECT id_rol FROM Rol WHERE LOWER(nombre) = 'administrador' LIMIT 1",
  );
  if (!roles.length) {
    throw new Error("No existe el rol Administrador. Ejecutá database/script.sql primero.");
  }
  const adminRoleId = Number(roles[0].id_rol);

  const [existingUsers] = await pool.execute<RowDataPacket[]>(
    "SELECT id_usuario, id_rol, email, numero_documento FROM Usuario WHERE email = ? OR numero_documento = ?",
    [email, documentNumber],
  );
  if (existingUsers.length) {
    const emailOwner = existingUsers.find((user) => String(user.email).toLowerCase() === email);
    const documentOwner = existingUsers.find((user) => String(user.numero_documento) === documentNumber);
    if (emailOwner && documentOwner && Number(emailOwner.id_usuario) === Number(documentOwner.id_usuario) && Number(emailOwner.id_rol) === adminRoleId) {
      console.log("La cuenta Administrador inicial ya existe; no se modificó.");
      return;
    }
    throw new Error("El email o documento ya pertenece a otra cuenta.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO Usuario
      (nombre, apellido, numero_documento, email, password_hash, id_rol, activo)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [firstName, lastName, documentNumber, email, passwordHash, adminRoleId],
  );

  console.log(`Cuenta Administrador inicial creada (id_usuario=${result.insertId}, email=${email}).`);
}

seedInitialAdmin()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "No se pudo crear el Administrador inicial.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
