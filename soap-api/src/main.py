from spyne import Application, rpc, ServiceBase, Integer, Unicode, Iterable, ComplexModel
from spyne.protocol.soap import Soap11
from spyne.server.wsgi import WsgiApplication
from .database import SessionLocal, engine, Base
from .models import Alumno
import logging

# Create tables
Base.metadata.create_all(bind=engine)

class AlumnoModel(ComplexModel):
    id = Integer
    matricula = Unicode
    nombre = Unicode
    apellido = Unicode
    email = Unicode
    fecha_nacimiento = Unicode # Simplified as string for SOAP

class AlumnoService(ServiceBase):
    @rpc(Unicode, Unicode, Unicode, Unicode, Unicode, _returns=Unicode)
    def create_alumno(ctx, matricula, nombre, apellido, email, fecha_nacimiento):
        db = SessionLocal()
        try:
            nuevo_alumno = Alumno(
                matricula=matricula,
                nombre=nombre,
                apellido=apellido,
                email=email,
                fecha_nacimiento=fecha_nacimiento
            )
            db.add(nuevo_alumno)
            db.commit()
            return f"Alumno creado con ID: {nuevo_alumno.id}"
        except Exception as e:
            db.rollback()
            return f"Error: {str(e)}"
        finally:
            db.close()

    @rpc(Integer, _returns=AlumnoModel)
    def get_alumno(ctx, alumno_id):
        db = SessionLocal()
        try:
            alumno = db.query(Alumno).filter(Alumno.id == alumno_id).first()
            if alumno:
                return AlumnoModel(
                    id=alumno.id,
                    matricula=alumno.matricula,
                    nombre=alumno.nombre,
                    apellido=alumno.apellido,
                    email=alumno.email,
                    fecha_nacimiento=str(alumno.fecha_nacimiento)
                )
            return None
        finally:
            db.close()

    @rpc(_returns=Iterable(AlumnoModel))
    def list_alumnos(ctx):
        db = SessionLocal()
        try:
            alumnos = db.query(Alumno).all()
            for alumno in alumnos:
                yield AlumnoModel(
                    id=alumno.id,
                    matricula=alumno.matricula,
                    nombre=alumno.nombre,
                    apellido=alumno.apellido,
                    email=alumno.email,
                    fecha_nacimiento=str(alumno.fecha_nacimiento)
                )
        finally:
            db.close()


    @rpc(Iterable(Unicode), _returns=Unicode)
    def delete_alumnos(ctx, matriculas):
        """
        Elimina una lista de alumnos por matrícula.
        """
        print(f"DEBUG: delete_alumnos called")
        db = SessionLocal()
        resultados = []
        try:
            # Spyne might pass a generator, convert to list to debug
            lista_matriculas = list(matriculas)
            print(f"DEBUG: Matriculas recibidas: {lista_matriculas}")
            
            for mat in lista_matriculas:
                print(f"DEBUG: Procesando matricula: '{mat}'")
                alumno = db.query(Alumno).filter(Alumno.matricula == mat).first()
                if alumno:
                    db.delete(alumno)
                    resultados.append(f"Eliminado: {mat}")
                    print(f"DEBUG: Eliminado {mat}")
                else:
                    resultados.append(f"No encontrado: {mat}")
                    print(f"DEBUG: No encontrado {mat}")
            
            db.commit()
            print("DEBUG: Commit exitoso")
            return ", ".join(resultados)
        except Exception as e:
            db.rollback()
            print(f"DEBUG: Error: {e}")
            return f"Error eliminando alumnos: {str(e)}"
        finally:
            db.close()

application = Application(
    [AlumnoService],
    tns='spyne.examples.hello.soap',
    in_protocol=Soap11(validator='lxml'),
    out_protocol=Soap11()
)

class CORSMiddleware(object):
    def __init__(self, app):
        self.app = app

    def __call__(self, environ, start_response):
        if environ.get('REQUEST_METHOD') == 'OPTIONS':
            start_response('200 OK', [
                ('Access-Control-Allow-Origin', '*'),
                ('Access-Control-Allow-Methods', 'POST, GET, OPTIONS'),
                ('Access-Control-Allow-Headers', 'Content-Type, SOAPAction'),
            ])
            return []

        def custom_start_response(status, headers, exc_info=None):
            headers.append(('Access-Control-Allow-Origin', '*'))
            return start_response(status, headers, exc_info)

        return self.app(environ, custom_start_response)

wsgi_application = WsgiApplication(application)
wsgi_application = CORSMiddleware(wsgi_application)

if __name__ == '__main__':
    from wsgiref.simple_server import make_server
    logging.basicConfig(level=logging.INFO)
    logging.getLogger('spyne.protocol.xml').setLevel(logging.INFO)

    server = make_server('0.0.0.0', 8000, wsgi_application)
    print("Listening to http://0.0.0.0:8000")
    print("WSDL is at: http://0.0.0.0:8000/?wsdl")
    server.serve_forever()
