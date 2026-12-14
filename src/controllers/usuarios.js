import db from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";


// Cuentas de prueba de la demo pública: no se pueden editar, desactivar ni cambiar de rol,
// así la demo sigue funcionando para la próxima persona que la pruebe.
const CUENTAS_DEMO = [3, 4, 5];
function esCuentaDemo(id) {
  return CUENTAS_DEMO.includes(Number(id));
}
const MENSAJE_DEMO = "Las cuentas de prueba de la demo no se pueden modificar";

function esContrasenaFuerte(contrasena) {
  // al menos 8 caracteres, una minúscula, una mayúscula y un número
  const patron = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  return patron.test(contrasena);
}


export async function getUsuarios(req, res) {
  try {
    const [rows] = await db.query(
      "SELECT id, nombre, email, rol FROM usuarios WHERE activo = 1"
    );

    res.json(rows);
  } catch (error) {
    console.error("Error obteniendo usuarios:", error);
    res.status(500).json({ mensaje: "Error interno del servidor" });
  }
}

export async function getUsuarioPorId(req, res) {
  try {
    const usuarioId = req.params.id; 

    const [rows] = await db.query(
      "SELECT id, nombre, email, rol FROM usuarios WHERE id = ? AND activo = 1",
      [ usuarioId ]
    );

    if (rows.length === 0) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error("Error obteniendo usuario:", error);
    res.status(500).json({ mensaje: "Error interno del servidor" });
  }
}

export async function crearUsuario(req, res) {
  try {
    const { nombre, email, contrasena } = req.body;

    // validar campos
    if (!nombre || !email || !contrasena) {
      return res.status(400).json({ mensaje: "Faltan campos obligatorios" });
    }

    // email repetido
    const [rows] = await db.query(
      "SELECT email FROM usuarios WHERE email = ?",
      [email]
    );

    if (rows.length > 0) {
      return res.status(400).json({ mensaje: "Email ya registrado" });
    }

    // contraseña fuerte
    if (!esContrasenaFuerte(contrasena)) {
      return res.status(400).json({ mensaje: "Contraseña débil" });
    }

    // encriptar contraseña
    const contrasenaEncriptada = await bcrypt.hash(contrasena, 10);

     
    const rolPorDefecto = "cajero";  

    const [result] = await db.query(
      "INSERT INTO usuarios (nombre, email, contrasena, rol) VALUES (?, ?, ?, ?)",
      [nombre, email, contrasenaEncriptada, rolPorDefecto]
    );

    return res.status(201).json({
      mensaje: "Usuario creado correctamente",
      usuarioId: result.insertId,
      rol: rolPorDefecto
    });

  } catch (error) {
    console.error("Error creando usuario:", error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
}


export async function actualizarUsuario(req, res) {
  try {
    const usuarioId = req.params.id;

    if (esCuentaDemo(usuarioId)) {
      return res.status(403).json({ mensaje: MENSAJE_DEMO });
    }
    const { nombre, email, contrasena } = req.body;

    if (!nombre && !email && !contrasena) {
      return res
        .status(400)
        .json({ mensaje: "Debes enviar al menos un campo para actualizar" });
    }

    
    const campos = [];
    const valores = [];

    if (nombre) {
      campos.push("nombre = ?");
      valores.push(nombre);
    }

    if (email) {
       
      const [existe] = await db.query(
        "SELECT id FROM usuarios WHERE email = ? AND id <> ?",
        [email, usuarioId]
      );

      if (existe.length > 0) {
        return res.status(400).json({ mensaje: "Email ya registrado" });
      }

      campos.push("email = ?");
      valores.push(email);
    }

    if (contrasena) {
      
      if (!esContrasenaFuerte(contrasena)) {
        return res.status(400).json({ mensaje: "Contraseña débil" });
      }

      const contrasenaEncriptada = await bcrypt.hash(contrasena, 10);
      campos.push("contrasena = ?");
      valores.push(contrasenaEncriptada);
    }

     
    valores.push(usuarioId);

    const sql = `UPDATE usuarios SET ${campos.join(", ")} WHERE id = ?`;

    const [result] = await db.query(sql, valores);

    if (result.affectedRows === 0) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }

    res.json({ mensaje: "Usuario actualizado correctamente" });
  } catch (error) {
    console.error("Error actualizando usuario:", error);
    res.status(500).json({ mensaje: "Error interno del servidor" });
  }
}


export async function eliminarUsuario(req, res) {
  try {
    const usuarioId = req.params.id;

    if (esCuentaDemo(usuarioId)) {
      return res.status(403).json({ mensaje: MENSAJE_DEMO });
    }

    const [result] = await db.query(
      "UPDATE usuarios SET activo = 0 WHERE id = ?",
      [usuarioId]
    );

    // Si no se modificó ninguna fila el usuario no existe
    if (result.affectedRows === 0) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }

    //  se desactivó correctamente
    res.json({ mensaje: "Usuario desactivado correctamente" });

  } catch (error) {
    console.error("Error desactivando usuario:", error);
    res.status(500).json({ mensaje: "Error interno del servidor" });
  }
}

export async function loginUsuario(req, res) {
  try {
    const { email, contrasena } = req.body;

    //validar campos vacíos
    if (!email || !contrasena) {
      return res.status(400).json({ mensaje: "Email y contraseña son obligatorios" });
    }

    // buscar usuario por email
    const [rows] = await db.query(
      "SELECT * FROM usuarios WHERE email = ? AND activo = 1",
      [email]
    );

    // si no existe el usuario
    if (rows.length === 0) {
      return res.status(400).json({ mensaje: "Credenciales inválidas" });
    }

    // comparar contraseñas
    const passwordValida = await bcrypt.compare(contrasena, rows[0].contrasena);
    if (!passwordValida) {
      return res.status(400).json({ mensaje: "Credenciales inválidas" });
    }

        // generar token
        const token = jwt.sign(
        {
            id: rows[0].id,
            nombre: rows[0].nombre,
            rol: rows[0].rol
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES }
        );

    // respuesta final
    res.json({
        mensaje: "Login exitoso",
        token,
        usuario: {
            id: rows[0].id,
            nombre: rows[0].nombre,
            email: rows[0].email,
            rol: rows[0].rol  
        }
    });


  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ mensaje: "Error interno del servidor" });
  }
}

export async function cambiarRolUsuario(req, res) {
  try {
    const usuarioId = req.params.id;

    if (esCuentaDemo(usuarioId)) {
      return res.status(403).json({ mensaje: MENSAJE_DEMO });
    }
    const { rol } = req.body;

    const ROLES_VALIDOS = ["admin", "cajero", "empleado", "cocina"];

    if (!rol || !ROLES_VALIDOS.includes(rol)) {
      return res.status(400).json({
        mensaje: `Rol inválido. Usá: ${ROLES_VALIDOS.join(", ")}`
      });
    }

    const [result] = await db.query(
      "UPDATE usuarios SET rol = ? WHERE id = ? AND activo = 1",
      [rol, usuarioId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }

    return res.json({ mensaje: "Rol actualizado correctamente", rol });
  } catch (error) {
    console.error("Error cambiando rol:", error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
}





