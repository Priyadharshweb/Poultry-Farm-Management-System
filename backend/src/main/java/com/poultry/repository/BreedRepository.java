package com.poultry.repository;

import com.poultry.entity.Breed;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BreedRepository extends JpaRepository<Breed, Long> {
    boolean existsByBreedName(String breedName);
    boolean existsByBreedNameAndBreedIdNot(String breedName, Long breedId);
}
