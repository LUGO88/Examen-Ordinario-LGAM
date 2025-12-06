package com.uav.restapi.service;

import com.uav.restapi.model.Curso;
import com.uav.restapi.repository.CursoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class CursoService {

    @Autowired
    private CursoRepository cursoRepository;

    public List<Curso> getAllCursos() {
        return cursoRepository.findAll();
    }

    public List<Curso> searchCursos(String nombre, java.time.LocalDate fechaInicio) {
        if (nombre != null && !nombre.isEmpty()) {
            return cursoRepository.findByNombreContaining(nombre);
        } else if (fechaInicio != null) {
            return cursoRepository.findByFechaInicio(fechaInicio);
        }
        return cursoRepository.findAll();
    }

    public Optional<Curso> getCursoById(Long id) {
        return cursoRepository.findById(id);
    }

    public Curso createCurso(Curso curso) {
        return cursoRepository.save(curso);
    }

    public Optional<Curso> updateCurso(Long id, Curso cursoDetails) {
        return cursoRepository.findById(id).map(curso -> {
            curso.setCodigo(cursoDetails.getCodigo());
            curso.setNombre(cursoDetails.getNombre());
            curso.setDescripcion(cursoDetails.getDescripcion());
            curso.setCreditos(cursoDetails.getCreditos());
            return cursoRepository.save(curso);
        });
    }

    public boolean deleteCurso(Long id) {
        return cursoRepository.findById(id).map(curso -> {
            cursoRepository.delete(curso);
            return true;
        }).orElse(false);
    }
}
