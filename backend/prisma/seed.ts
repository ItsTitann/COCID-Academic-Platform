import { PrismaClient, Role, AcademicLevel } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

// Helper para encontrar archivos de migración
function findMigrationFile(filename: string): string {
  const candidates = [
    path.join(process.cwd(), 'migracion', filename),
    path.join(process.cwd(), '..', 'migracion', filename),
    path.resolve(__dirname, '..', '..', 'migracion', filename),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(`No se encontró el archivo de migración: ${filename}`);
}

// Parser robusto para sentencias de volcado MySQL INSERT INTO
function parseSqlRows(filePath: string): string[][] {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const rows: string[][] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('(')) continue;
    if (!trimmed.endsWith('),') && !trimmed.endsWith(');') && !trimmed.endsWith(')')) continue;

    let str = trimmed.substring(1);
    if (str.endsWith(';')) str = str.slice(0, -1);
    if (str.endsWith(',')) str = str.slice(0, -1);
    if (str.endsWith(')')) str = str.slice(0, -1);

    const vals: string[] = [];
    let cur = '';
    let inStr = false;
    let escape = false;

    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (inStr) {
        if (escape) {
          cur += c;
          escape = false;
        } else if (c === '\\') {
          escape = true;
        } else if (c === '\'') {
          if (str[i + 1] === '\'') {
            cur += '\'';
            i++;
          } else {
            inStr = false;
          }
        } else {
          cur += c;
        }
      } else {
        if (c === '\'') {
          inStr = true;
        } else if (c === ',') {
          vals.push(cleanVal(cur));
          cur = '';
        } else {
          cur += c;
        }
      }
    }
    vals.push(cleanVal(cur));
    rows.push(vals);
  }
  return rows;
}

function cleanVal(v: string): string {
  const trimmed = v.trim();
  if (trimmed === 'NULL' || trimmed === 'null') return '';
  return trimmed;
}

function parseDateOrNull(v: string | null | undefined): Date | null {
  if (!v || v.trim() === '' || v === '0000-00-00' || v === '0000-00-00 00:00:00') return null;
  const d = new Date(v.trim());
  return isNaN(d.getTime()) ? null : d;
}

function resolveAcademicLevel(cursando: string): AcademicLevel {
  const lower = cursando.toLowerCase();
  if (lower.includes('doctorado')) return AcademicLevel.DOCTORATE;
  if (lower.includes('maestría') || lower.includes('maestria') || lower.includes('especialidad')) return AcademicLevel.MASTER;
  return AcademicLevel.UNDERGRADUATE;
}

async function main() {
  console.log('====================================================');
  console.log('🚀 INICIANDO MIGRACIÓN Y SIEMBRA DE DATOS COCID');
  console.log('====================================================');

  // 1. Administrador por defecto
  const adminPassword = 'Admin123*';
  const adminHash = await bcrypt.hash(adminPassword, 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@cocid.edu.mx' },
    update: {},
    create: {
      nombre: 'Administrador',
      apellido: 'COCID',
      email: 'admin@cocid.edu.mx',
      password_hash: adminHash,
      rol: Role.ADMIN,
      activo: true,
    },
  });
  console.log(`✔ Administrador institucional asegurado: ${admin.email}`);

  // 1.1 Configuración inicial de IA (Gemini)
  const existingAiCount = await prisma.aiConfiguration.count();
  if (existingAiCount === 0) {
    await prisma.aiConfiguration.create({
      data: {
        providerName: 'Gemini',
        modelName: 'gemini-1.5-flash',
        apiKey: process.env.GEMINI_API_KEY || 'AIzaSyDemoKeyExampleCocid2026',
        isActive: true,
        tokenUsage: 14250,
        tokenLimit: 1000000,
        lastChecked: new Date(),
      },
    });
    console.log('✔ Configuración inicial de IA (Gemini) creada exitosamente');
  }

  // 2. Migración de Docentes
  const docentesFile = findMigrationFile('docentes.txt');
  console.log(`📄 Leyendo docentes desde: ${docentesFile}`);
  const docentesRaw = parseSqlRows(docentesFile);
  console.log(`📦 Registros de docentes extraídos: ${docentesRaw.length}`);

  let docentesInsertados = 0;
  let docentesUsuariosCreados = 0;

  for (const d of docentesRaw) {
    const id = parseInt(d[0], 10);
    const nombreCompleto = d[1];
    const correoPersonal = d[2] || null;
    const correoInstitucional = d[3] || null;
    const contrasena = d[4] || null;
    const telefono = d[5] || null;
    const usuario = d[6] || null;
    const passwordSistema = d[7] || null;
    const nombres = d[8] || nombreCompleto.split(' ')[0];
    const apellidos = d[9] || nombreCompleto.split(' ').slice(1).join(' ');
    const genero = d[10] || null;
    const puesto = d[11] || 'Docente';
    const area = d[12] || null;
    const vigenciaInicio = parseDateOrNull(d[13]);
    const vigenciaFin = parseDateOrNull(d[14]);
    const foto = d[15] || null;
    const bloqueado = d[16] === '1';
    const passwordVisible = d[17] || null;
    const fechaInicioCicloLogros = parseDateOrNull(d[18]);

    // A. Guardar en tabla dedicada 'docentes'
    await prisma.docente.upsert({
      where: { id },
      update: {
        nombreCompleto,
        correoPersonal,
        correoInstitucional,
        contrasena,
        telefono,
        usuario,
        passwordSistema,
        nombres,
        apellidos,
        genero,
        puesto,
        area,
        vigenciaInicio,
        vigenciaFin,
        foto,
        bloqueado,
        passwordVisible,
        fechaInicioCicloLogros,
      },
      create: {
        id,
        nombreCompleto,
        correoPersonal,
        correoInstitucional,
        contrasena,
        telefono,
        usuario,
        passwordSistema,
        nombres,
        apellidos,
        genero,
        puesto,
        area,
        vigenciaInicio,
        vigenciaFin,
        foto,
        bloqueado,
        passwordVisible,
        fechaInicioCicloLogros,
      },
    });
    docentesInsertados++;

    // B. Unificar en cuenta institucional User
    const rawEmail = correoInstitucional && correoInstitucional.trim() !== '' 
      ? correoInstitucional.trim() 
      : (correoPersonal && correoPersonal.trim() !== '' ? correoPersonal.trim() : `docente.${id}@cocid.edu.mx`);
    const email = rawEmail.toLowerCase();

    const plainPassword = passwordSistema && passwordSistema.trim() !== '' 
      ? passwordSistema.trim() 
      : (contrasena && contrasena.trim() !== '' ? contrasena.trim() : 'Docente*2025');
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        nombre: nombres,
        apellido: apellidos,
        rol: Role.TEACHER,
        activo: !bloqueado,
      },
      create: {
        email,
        nombre: nombres,
        apellido: apellidos,
        password_hash: passwordHash,
        rol: Role.TEACHER,
        activo: !bloqueado,
      },
    });

    // C. Perfil de usuario (avatar, teléfono)
    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: {
        telefono,
        avatarUrl: foto,
      },
      create: {
        userId: user.id,
        telefono,
        avatarUrl: foto,
      },
    });

    // D. Perfil de Docente (TeacherProfile)
    await prisma.teacherProfile.upsert({
      where: { userId: user.id },
      update: {
        usuarioSistema: usuario,
        puesto,
        area,
        genero,
        correoPersonal,
        vigenciaInicio,
        vigenciaFin,
        fechaInicioCicloLogros,
      },
      create: {
        userId: user.id,
        usuarioSistema: usuario,
        puesto,
        area,
        genero,
        correoPersonal,
        vigenciaInicio,
        vigenciaFin,
        fechaInicioCicloLogros,
      },
    });
    docentesUsuariosCreados++;
  }
  console.log(`✔ Docentes procesados: ${docentesInsertados} en tabla 'docentes', ${docentesUsuariosCreados} en 'users'`);

  // 3. Migración de Alumnos
  const alumnosFile = findMigrationFile('alumnos.txt');
  console.log(`📄 Leyendo alumnos desde: ${alumnosFile}`);
  const alumnosRaw = parseSqlRows(alumnosFile);
  console.log(`📦 Registros de alumnos extraídos: ${alumnosRaw.length}`);

  let alumnosInsertados = 0;
  let alumnosUsuariosCreados = 0;
  let usuariosConDobleRol = 0;

  for (const a of alumnosRaw) {
    const idAlumno = parseInt(a[0], 10);
    const nombre = a[1];
    const segundoNombre = a[2] || null;
    const apellidoPaterno = a[3] || '';
    const apellidoMaterno = a[4] || null;
    const puesto = a[5] || 'Alumno';
    const cursando = a[6] || '';
    const generacion = a[7] || '';
    const telefono = a[8] || null;
    const correo = a[9].toLowerCase().trim();
    const matricula = a[10].trim();
    const usuario = a[11] || matricula;
    const contrasena = a[12] || 'Alumno*2025';
    const foto = a[13] || null;
    const vigencia = parseDateOrNull(a[14]) || new Date('2028-12-31');
    const idCarrera = parseInt(a[15], 10) || 1;
    const bloqueado = a[16] === '1';
    const semestreActual = a[17] || null;
    const passwordVisible = a[18] || null;
    const fechaRegistro = parseDateOrNull(a[19]);
    const fechaUltimoAvisoVencimiento = parseDateOrNull(a[20]);
    const situacion = a[21] || 'activo';
    const fechaSituacion = parseDateOrNull(a[22]);
    const motivoSituacion = a[23] || null;
    const fechaInicioCicloLogros = parseDateOrNull(a[24]);

    // A. Guardar en tabla dedicada 'alumnos'
    await prisma.alumno.upsert({
      where: { matricula },
      update: {
        nombre,
        segundoNombre,
        apellidoPaterno,
        apellidoMaterno,
        puesto,
        cursando,
        generacion,
        telefono,
        correo,
        usuario,
        contrasena,
        foto,
        vigencia,
        idCarrera,
        bloqueado,
        semestreActual,
        passwordVisible,
        fechaRegistro,
        fechaUltimoAvisoVencimiento,
        situacion,
        fechaSituacion,
        motivoSituacion,
        fechaInicioCicloLogros,
      },
      create: {
        idAlumno,
        nombre,
        segundoNombre,
        apellidoPaterno,
        apellidoMaterno,
        puesto,
        cursando,
        generacion,
        telefono,
        correo,
        matricula,
        usuario,
        contrasena,
        foto,
        vigencia,
        idCarrera,
        bloqueado,
        semestreActual,
        passwordVisible,
        fechaRegistro,
        fechaUltimoAvisoVencimiento,
        situacion,
        fechaSituacion,
        motivoSituacion,
        fechaInicioCicloLogros,
      },
    });
    alumnosInsertados++;

    // B. Unificar en cuenta institucional User
    const nombreCompleto = segundoNombre ? `${nombre} ${segundoNombre}`.trim() : nombre.trim();
    const apellidoCompleto = apellidoPaterno.trim() || 'Estudiante';
    const passwordHash = await bcrypt.hash(contrasena, 10);

    // Verificar si el usuario ya existe (ej. un Docente que también estudia un posgrado)
    const existingUser = await prisma.user.findUnique({
      where: { email: correo },
    });

    let userId: string;

    if (existingUser) {
      userId = existingUser.id;
      usuariosConDobleRol++;
      // No degradamos el rol si ya es TEACHER o ADMIN, pero actualizamos estado
      await prisma.user.update({
        where: { id: userId },
        data: {
          activo: existingUser.activo && !bloqueado,
        },
      });
    } else {
      const newUser = await prisma.user.create({
        data: {
          email: correo,
          nombre: nombreCompleto,
          apellido: apellidoCompleto,
          password_hash: passwordHash,
          rol: Role.STUDENT,
          activo: !bloqueado,
        },
      });
      userId = newUser.id;
      alumnosUsuariosCreados++;
    }

    // C. Perfil de usuario (UserProfile)
    await prisma.userProfile.upsert({
      where: { userId },
      update: {
        apellidoMaterno,
        telefono: telefono || undefined,
        avatarUrl: foto || undefined,
      },
      create: {
        userId,
        apellidoMaterno,
        telefono,
        avatarUrl: foto,
      },
    });

    // D. Perfil de Estudiante (StudentProfile)
    const academicLevel = resolveAcademicLevel(cursando);
    await prisma.studentProfile.upsert({
      where: { userId },
      update: {
        matricula,
        cursando,
        generacion,
        semestreActual,
        situacion,
        vigencia,
        idCarrera,
        motivoSituacion,
        fechaRegistro,
        fechaSituacion,
        fechaInicioCicloLogros,
        studyField: cursando,
        academicLevel,
      },
      create: {
        userId,
        matricula,
        cursando,
        generacion,
        semestreActual,
        situacion,
        vigencia,
        idCarrera,
        motivoSituacion,
        fechaRegistro,
        fechaSituacion,
        fechaInicioCicloLogros,
        studyField: cursando,
        academicLevel,
        gpa: 9.0, // Calificación referencial inicial
        researchInterests: [cursando],
        languages: ['Español'],
      },
    });
  }

  console.log(`✔ Alumnos procesados: ${alumnosInsertados} en tabla 'alumnos', ${alumnosUsuariosCreados} nuevos en 'users'`);
  console.log(`ℹ Usuarios con doble perfil detectados (Docente + Alumno de Posgrado): ${usuariosConDobleRol}`);

  // Resumen final de conteos en base de datos
  const totalUsers = await prisma.user.count();
  const totalDocentes = await prisma.docente.count();
  const totalAlumnos = await prisma.alumno.count();
  const totalTeacherProfiles = await prisma.teacherProfile.count();
  const totalStudentProfiles = await prisma.studentProfile.count();

  console.log('====================================================');
  console.log('📊 RESUMEN FINAL EN POSTGRESQL');
  console.log('====================================================');
  console.log(`- Total Usuarios Unificados (users):        ${totalUsers}`);
  console.log(`- Total Registros en tabla 'docentes':      ${totalDocentes}`);
  console.log(`- Total Registros en tabla 'alumnos':       ${totalAlumnos}`);
  console.log(`- Perfiles Docentes (teacher_profiles):     ${totalTeacherProfiles}`);
  console.log(`- Perfiles Estudiantes (student_profiles):   ${totalStudentProfiles}`);
  console.log('====================================================');
  console.log('🎉 MIGRACIÓN COMPLETADA CON ÉXITO');
  console.log('====================================================');
}

main()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('❌ Error durante la migración:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
