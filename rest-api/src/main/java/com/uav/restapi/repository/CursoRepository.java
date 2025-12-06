package com.uav.restapi.repository;

import com.uav.restapi.model.Curso;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface CursoRepository extends JpaRepository<Curso, Long> {
    List<Curso> findByNombreContaining(String nombre);

    List<Curso> findByFechaInicio(LocalDate fechaInicio);
}
