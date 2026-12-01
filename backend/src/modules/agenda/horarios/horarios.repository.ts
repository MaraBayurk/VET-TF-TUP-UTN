
import pool from '../../../config/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export interface HorarioExistente extends RowDataPacket {
    id_horario: number;
    hora_inicio: string;
    hora_fin: string;
}

export interface HorarioAtencion extends RowDataPacket {
    id_horario: number;
    id_veterinario: number;
    dia_semana: number;
    hora_inicio: string;
    hora_fin: string;
    intervalo_minutos: number;
    activo: number;
}

export interface HorarioExcepcion extends RowDataPacket {
    fecha: string;
    cerrado: number;
    intervalo_minutos: number;
    franjas: { hora_inicio: string; hora_fin: string }[];
}

interface DatosHorario {
    idVeterinario: number;
    diaSemana: number;
    horaInicio: string;
    horaFin: string;
    intervaloMinutos: number;
}

class HorariosRepository {

    async obtenerExcepcion(idVeterinario: number, fecha: string): Promise<HorarioExcepcion | null> {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT id_excepcion, DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha, cerrado, intervalo_minutos
             FROM HorarioAtencionExcepcion
             WHERE id_veterinario = ? AND fecha = ? LIMIT 1`,
            [idVeterinario, fecha]
        );
        if (!rows.length) return null;

        const [franjas] = await pool.query<RowDataPacket[]>(
            `SELECT TIME_FORMAT(hora_inicio, '%H:%i:%s') AS hora_inicio,
                    TIME_FORMAT(hora_fin, '%H:%i:%s') AS hora_fin
             FROM HorarioAtencionExcepcionFranja
             WHERE id_excepcion = ? ORDER BY hora_inicio`,
            [rows[0].id_excepcion]
        );
        return { ...rows[0], franjas } as HorarioExcepcion;
    }

    async guardarExcepcion(datos: {
        idVeterinario: number;
        fecha: string;
        cerrado: boolean;
        intervaloMinutos: number;
        franjas: { horaInicio: string; horaFin: string }[];
    }): Promise<void> {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();
            await connection.execute(
                `INSERT INTO HorarioAtencionExcepcion (id_veterinario, fecha, cerrado, intervalo_minutos)
                 VALUES (?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE cerrado = VALUES(cerrado), intervalo_minutos = VALUES(intervalo_minutos)`,
                [datos.idVeterinario, datos.fecha, datos.cerrado ? 1 : 0, datos.intervaloMinutos]
            );
            const [header] = await connection.query<RowDataPacket[]>(
                `SELECT id_excepcion FROM HorarioAtencionExcepcion WHERE id_veterinario = ? AND fecha = ?`,
                [datos.idVeterinario, datos.fecha]
            );
            const idExcepcion = header[0].id_excepcion as number;
            await connection.execute(`DELETE FROM HorarioAtencionExcepcionFranja WHERE id_excepcion = ?`, [idExcepcion]);
            for (const franja of datos.franjas) {
                await connection.execute(
                    `INSERT INTO HorarioAtencionExcepcionFranja (id_excepcion, hora_inicio, hora_fin)
                     VALUES (?, ?, ?)`,
                    [idExcepcion, franja.horaInicio, franja.horaFin]
                );
            }
            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    async eliminarExcepcion(idVeterinario: number, fecha: string): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `DELETE FROM HorarioAtencionExcepcion WHERE id_veterinario = ? AND fecha = ?`,
            [idVeterinario, fecha]
        );
        return result.affectedRows > 0;
    }

    async obtenerVeterinarioActivo(
        idVeterinario: number
    ): Promise<boolean> {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT v.id_veterinario
             FROM Veterinario v
             INNER JOIN Usuario u ON u.id_usuario = v.id_usuario
             WHERE v.id_veterinario = ?
               AND u.activo = 1
             LIMIT 1`,
            [idVeterinario]
        );

        return rows.length > 0;
    }

    async obtenerHorarioPorId(
        idHorario: number
    ): Promise<HorarioAtencion | null> {
        const [rows] = await pool.query<HorarioAtencion[]>(
            `SELECT
                id_horario,
                id_veterinario,
                dia_semana,
                TIME_FORMAT(hora_inicio, '%H:%i:%s') AS hora_inicio,
                TIME_FORMAT(hora_fin, '%H:%i:%s') AS hora_fin,
                intervalo_minutos,
                activo
             FROM HorarioAtencion
             WHERE id_horario = ?
               AND activo = 1
             LIMIT 1`,
            [idHorario]
        );

        return rows.length > 0 ? rows[0] : null;
    }

    async obtenerHorariosDelDia(
        idVeterinario: number,
        diaSemana: number,
        excluirId?: number
    ): Promise<HorarioExistente[]> {
        let sql = `
            SELECT
                id_horario,
                TIME_FORMAT(hora_inicio, '%H:%i:%s') AS hora_inicio,
                TIME_FORMAT(hora_fin, '%H:%i:%s') AS hora_fin
            FROM HorarioAtencion
            WHERE id_veterinario = ?
              AND dia_semana = ?
              AND activo = 1
        `;

        const parametros: number[] = [
            idVeterinario,
            diaSemana
        ];

        if (excluirId !== undefined) {
            sql += ' AND id_horario <> ?';
            parametros.push(excluirId);
        }

        const [rows] = await pool.query<HorarioExistente[]>(
            sql,
            parametros
        );

        return rows;
    }

    async listarHorarios(filtros: {
        idVeterinario?: number;
        diaSemana?: number;
    }): Promise<HorarioAtencion[]> {
        let sql = `
            SELECT
                id_horario,
                id_veterinario,
                dia_semana,
                TIME_FORMAT(hora_inicio, '%H:%i:%s') AS hora_inicio,
                TIME_FORMAT(hora_fin, '%H:%i:%s') AS hora_fin,
                intervalo_minutos,
                activo
            FROM HorarioAtencion
            WHERE activo = 1
        `;

        const parametros: number[] = [];

        if (filtros.idVeterinario !== undefined) {
            sql += ' AND id_veterinario = ?';
            parametros.push(filtros.idVeterinario);
        }

        if (filtros.diaSemana !== undefined) {
            sql += ' AND dia_semana = ?';
            parametros.push(filtros.diaSemana);
        }

        sql += ' ORDER BY id_veterinario, dia_semana, hora_inicio';

        const [rows] = await pool.query<HorarioAtencion[]>(
            sql,
            parametros
        );

        return rows;
    }

    async crearHorario(datos: DatosHorario): Promise<number> {
        const [result] = await pool.execute<ResultSetHeader>(
            `INSERT INTO HorarioAtencion (
                id_veterinario,
                dia_semana,
                hora_inicio,
                hora_fin,
                intervalo_minutos,
                activo
            )
            VALUES (?, ?, ?, ?, ?, 1)`,
            [
                datos.idVeterinario,
                datos.diaSemana,
                datos.horaInicio,
                datos.horaFin,
                datos.intervaloMinutos
            ]
        );

        return result.insertId;
    }

    async actualizarHorario(
        idHorario: number,
        datos: DatosHorario
    ): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `UPDATE HorarioAtencion
             SET
                id_veterinario = ?,
                dia_semana = ?,
                hora_inicio = ?,
                hora_fin = ?,
                intervalo_minutos = ?
             WHERE id_horario = ?
               AND activo = 1`,
            [
                datos.idVeterinario,
                datos.diaSemana,
                datos.horaInicio,
                datos.horaFin,
                datos.intervaloMinutos,
                idHorario
            ]
        );

        return result.affectedRows > 0;
    }

    async darBajaLogica(idHorario: number): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `UPDATE HorarioAtencion
             SET activo = 0
             WHERE id_horario = ?
               AND activo = 1`,
            [idHorario]
        );

        return result.affectedRows > 0;
    }
}

export default new HorariosRepository();
