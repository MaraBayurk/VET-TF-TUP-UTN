
import { Request, Response } from 'express';
import horariosRepository from './horarios.repository';

interface DatosHorario {
    idVeterinario: number;
    diaSemana: number;
    horaInicio: string;
    horaFin: string;
    intervaloMinutos: number;
}

const validarHora = (hora: unknown): hora is string => {
    if (typeof hora !== 'string') return false;

    return /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/.test(hora);
};

const validarFechaIso = (fecha: unknown): fecha is string => {
    if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
    const parsed = new Date(`${fecha}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === fecha;
};

const validarDatosHorario = (body: Record<string, unknown>): { datos?: DatosHorario; error?: string } => {
    const idVeterinario = Number(body.id_veterinario);
    const diaSemana = Number(body.dia_semana);
    const intervaloMinutos = Number(body.intervalo_minutos ?? 30);
    const horaInicio = body.hora_inicio;
    const horaFin = body.hora_fin;

    if (!Number.isInteger(idVeterinario) || idVeterinario <= 0) return { error: 'Debe indicar un veterinario válido.' };
    if (!Number.isInteger(diaSemana) || diaSemana < 1 || diaSemana > 7) return { error: 'El día de la semana debe estar entre 1 (lunes) y 7 (domingo).' };
    if (!validarHora(horaInicio) || !validarHora(horaFin)) return { error: 'Las horas deben tener formato HH:mm:ss.' };
    if (horaInicio >= horaFin) return { error: 'La hora de inicio debe ser anterior a la hora de finalización.' };
    if (!Number.isInteger(intervaloMinutos) || intervaloMinutos <= 0 || intervaloMinutos > 480) return { error: 'El intervalo debe ser un número entero entre 1 y 480 minutos.' };

    return { datos: { idVeterinario, diaSemana, horaInicio, horaFin, intervaloMinutos } };
};

export const listarHorarios = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const { id_veterinario, dia_semana } = req.query;

        const filtros: {
            idVeterinario?: number;
            diaSemana?: number;
        } = {};

        if (id_veterinario !== undefined) {
            const idVeterinario = Number(id_veterinario);

            if (!Number.isInteger(idVeterinario) || idVeterinario <= 0) {
                res.status(400).json({
                    status: 'error',
                    message: 'El ID del veterinario debe ser un número entero positivo.'
                });
                return;
            }

            filtros.idVeterinario = idVeterinario;
        }

        if (dia_semana !== undefined) {
            const diaSemana = Number(dia_semana);

            if (!Number.isInteger(diaSemana) || diaSemana < 1 || diaSemana > 7) {
                res.status(400).json({
                    status: 'error',
                    message: 'El día de la semana debe estar entre 1 (lunes) y 7 (domingo).'
                });
                return;
            }

            filtros.diaSemana = diaSemana;
        }

        const horarios = await horariosRepository.listarHorarios(filtros);

        res.status(200).json({
            status: 'success',
            message: 'Horarios de atención obtenidos exitosamente.',
            data: horarios
        });
    } catch (error) {
        console.error('Error al consultar horarios:', error);

        res.status(500).json({
            status: 'error',
            message: 'Error interno al consultar los horarios de atención.'
        });
    }
};

export const crearHorario = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const {
            id_veterinario,
            dia_semana,
            hora_inicio,
            hora_fin,
            intervalo_minutos = 30
        } = req.body;

        const idVeterinario = Number(id_veterinario);
        const diaSemana = Number(dia_semana);
        const intervalo = Number(intervalo_minutos);

        if (!Number.isInteger(idVeterinario) || idVeterinario <= 0) {
            res.status(400).json({
                status: 'error',
                message: 'Debe indicar un veterinario válido.'
            });
            return;
        }

        if (!Number.isInteger(diaSemana) || diaSemana < 1 || diaSemana > 7) {
            res.status(400).json({
                status: 'error',
                message: 'El día de la semana debe estar entre 1 (lunes) y 7 (domingo).'
            });
            return;
        }

        if (!validarHora(hora_inicio) || !validarHora(hora_fin)) {
            res.status(400).json({
                status: 'error',
                message: 'Las horas deben tener formato HH:mm:ss.'
            });
            return;
        }

        if (hora_inicio >= hora_fin) {
            res.status(400).json({
                status: 'error',
                message: 'La hora de inicio debe ser anterior a la hora de finalización.'
            });
            return;
        }

        if (!Number.isInteger(intervalo) || intervalo <= 0 || intervalo > 480) {
            res.status(400).json({
                status: 'error',
                message: 'El intervalo debe ser un número entero entre 1 y 480 minutos.'
            });
            return;
        }

        const veterinarioActivo =
            await horariosRepository.obtenerVeterinarioActivo(idVeterinario);

        if (!veterinarioActivo) {
            res.status(404).json({
                status: 'error',
                message: 'El veterinario no existe o está inactivo.'
            });
            return;
        }

        const horariosExistentes =
            await horariosRepository.obtenerHorariosDelDia(
                idVeterinario,
                diaSemana
            );

        const haySuperposicion = horariosExistentes.some(horario => {
            return (
                hora_inicio < horario.hora_fin &&
                hora_fin > horario.hora_inicio
            );
        });

        if (haySuperposicion) {
            res.status(409).json({
                status: 'error',
                message: 'El horario se superpone con otra franja activa del veterinario.'
            });
            return;
        }

        const idHorario = await horariosRepository.crearHorario({
            idVeterinario,
            diaSemana,
            horaInicio: hora_inicio,
            horaFin: hora_fin,
            intervaloMinutos: intervalo
        });

        res.status(201).json({
            status: 'success',
            message: 'Horario de atención registrado exitosamente.',
            data: {
                id_horario: idHorario,
                id_veterinario: idVeterinario,
                dia_semana: diaSemana,
                hora_inicio,
                hora_fin,
                intervalo_minutos: intervalo
            }
        });

    } catch (error) {
        console.error('Error al registrar horario:', error);

        res.status(500).json({
            status: 'error',
            message: 'Error interno al registrar el horario de atención.'
        });
    }
};

export const actualizarHorario = async (req: Request, res: Response): Promise<void> => {
    try {
        const idHorario = Number(req.params.id);
        if (!Number.isInteger(idHorario) || idHorario <= 0) {
            res.status(400).json({ status: 'error', message: 'El ID del horario no es válido.' });
            return;
        }

        const actual = await horariosRepository.obtenerHorarioActivo(idHorario);
        if (!actual) {
            res.status(404).json({ status: 'error', message: 'El horario no existe o ya está dado de baja.' });
            return;
        }

        const resultado = validarDatosHorario((req.body ?? {}) as Record<string, unknown>);
        if (!resultado.datos) {
            res.status(400).json({ status: 'error', message: resultado.error });
            return;
        }
        const datos = resultado.datos;

        if (!await horariosRepository.obtenerVeterinarioActivo(datos.idVeterinario)) {
            res.status(404).json({ status: 'error', message: 'El veterinario no existe o está inactivo.' });
            return;
        }

        const horariosExistentes = await horariosRepository.obtenerHorariosDelDia(datos.idVeterinario, datos.diaSemana, idHorario);
        const haySuperposicion = horariosExistentes.some((horario) => datos.horaInicio < horario.hora_fin && datos.horaFin > horario.hora_inicio);
        if (haySuperposicion) {
            res.status(409).json({ status: 'error', message: 'La franja horaria se superpone con otra franja activa del veterinario.' });
            return;
        }

        await horariosRepository.actualizarHorario({ idHorario, ...datos });
        res.status(200).json({ status: 'success', message: 'Horario actualizado exitosamente.' });
    } catch (error) {
        console.error('Error al actualizar horario:', error);
        res.status(500).json({ status: 'error', message: 'Error interno al actualizar el horario de atención.' });
    }
};

export const darDeBajaHorario = async (req: Request, res: Response): Promise<void> => {
    try {
        const idHorario = Number(req.params.id);
        if (!Number.isInteger(idHorario) || idHorario <= 0) {
            res.status(400).json({ status: 'error', message: 'El ID del horario no es válido.' });
            return;
        }
        const dadoDeBaja = await horariosRepository.darDeBajaHorario(idHorario);
        if (!dadoDeBaja) {
            res.status(404).json({ status: 'error', message: 'El horario no existe o ya está dado de baja.' });
            return;
        }
        res.status(200).json({ status: 'success', message: 'Horario dado de baja correctamente.' });
    } catch (error) {
        console.error('Error al dar de baja el horario:', error);
        res.status(500).json({ status: 'error', message: 'Error interno al dar de baja el horario.' });
    }
};

export const obtenerExcepcionHorario = async (req: Request, res: Response): Promise<void> => {
    try {
        const idVeterinario = Number(req.query.id_veterinario);
        const fecha = req.query.fecha;
        if (!Number.isInteger(idVeterinario) || idVeterinario <= 0 || !validarFechaIso(fecha)) {
            res.status(400).json({ status: 'error', message: 'Debe indicar veterinario y fecha válidos.' });
            return;
        }
        const excepcion = await horariosRepository.obtenerExcepcion(idVeterinario, fecha);
        res.status(200).json({ status: 'success', data: excepcion });
    } catch (error) {
        console.error('Error al consultar la excepción de horario:', error);
        res.status(500).json({ status: 'error', message: 'Error interno al consultar la excepción de horario.' });
    }
};

export const guardarExcepcionHorario = async (req: Request, res: Response): Promise<void> => {
    try {
        const idVeterinario = Number(req.body?.id_veterinario);
        const fecha = req.body?.fecha;
        const cerrado = req.body?.cerrado === true;
        const intervaloMinutos = Number(req.body?.intervalo_minutos ?? 30);
        const franjas = req.body?.franjas;
        if (!Number.isInteger(idVeterinario) || idVeterinario <= 0 || !validarFechaIso(fecha)) {
            res.status(400).json({ status: 'error', message: 'Debe indicar veterinario y fecha válidos.' });
            return;
        }
        if (!Number.isInteger(intervaloMinutos) || intervaloMinutos <= 0 || intervaloMinutos > 480) {
            res.status(400).json({ status: 'error', message: 'El intervalo debe ser un número entero entre 1 y 480 minutos.' });
            return;
        }
        if (!Array.isArray(franjas) || (!cerrado && franjas.length === 0)) {
            res.status(400).json({ status: 'error', message: 'Agregá al menos una franja o marcá el día como cerrado.' });
            return;
        }
        const franjasNormalizadas: { horaInicio: string; horaFin: string }[] = [];
        for (const franja of franjas) {
            if (!validarHora(franja?.hora_inicio) || !validarHora(franja?.hora_fin) || franja.hora_inicio >= franja.hora_fin) {
                res.status(400).json({ status: 'error', message: 'Cada franja debe tener horas válidas y de inicio anterior al fin.' });
                return;
            }
            if (franjasNormalizadas.some((actual) => franja.hora_inicio < actual.horaFin && franja.hora_fin > actual.horaInicio)) {
                res.status(409).json({ status: 'error', message: 'Las franjas del día se superponen.' });
                return;
            }
            franjasNormalizadas.push({ horaInicio: franja.hora_inicio, horaFin: franja.hora_fin });
        }
        if (!await horariosRepository.obtenerVeterinarioActivo(idVeterinario)) {
            res.status(404).json({ status: 'error', message: 'El veterinario no existe o está inactivo.' });
            return;
        }
        await horariosRepository.guardarExcepcion({ idVeterinario, fecha, cerrado, intervaloMinutos, franjas: cerrado ? [] : franjasNormalizadas });
        res.status(200).json({ status: 'success', message: 'La disponibilidad puntual se guardó correctamente.' });
    } catch (error) {
        console.error('Error al guardar la excepción de horario:', error);
        res.status(500).json({ status: 'error', message: 'Error interno al guardar la excepción de horario.' });
    }
};

export const eliminarExcepcionHorario = async (req: Request, res: Response): Promise<void> => {
    try {
        const idVeterinario = Number(req.query.id_veterinario);
        const fecha = req.query.fecha;
        if (!Number.isInteger(idVeterinario) || idVeterinario <= 0 || !validarFechaIso(fecha)) {
            res.status(400).json({ status: 'error', message: 'Debe indicar veterinario y fecha válidos.' });
            return;
        }
        const eliminada = await horariosRepository.eliminarExcepcion(idVeterinario, fecha);
        if (!eliminada) {
            res.status(404).json({ status: 'error', message: 'No hay una excepción configurada para esa fecha.' });
            return;
        }
        res.status(200).json({ status: 'success', message: 'Se restauró la configuración semanal para esa fecha.' });
    } catch (error) {
        console.error('Error al restaurar el horario semanal:', error);
        res.status(500).json({ status: 'error', message: 'Error interno al restaurar el horario semanal.' });
    }
};
