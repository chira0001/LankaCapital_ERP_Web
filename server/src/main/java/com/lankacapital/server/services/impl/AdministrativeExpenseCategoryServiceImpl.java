package com.lankacapital.server.services.impl;

import com.lankacapital.server.dtos.AdminDto.AdministrativeExpenseCategoryResponseDto;
import com.lankacapital.server.entities.Employee;
import com.lankacapital.server.entities.AdministrativeExpenseCategory;
import com.lankacapital.server.exceptions.ResourceExistException;
import com.lankacapital.server.exceptions.ResourceNotFoundException;
import com.lankacapital.server.mappers.AdministrativeExpenseCategoryMapper;
import com.lankacapital.server.repositories.EmployeeRepository;
import com.lankacapital.server.repositories.AdministrativeExpenseRepository;
import com.lankacapital.server.repositories.AdministrativeExpenseCategoryRepository;
import com.lankacapital.server.services.AdministrativeExpenseCategoryService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@AllArgsConstructor
public class AdministrativeExpenseCategoryServiceImpl implements AdministrativeExpenseCategoryService {

    private AdministrativeExpenseCategoryRepository administrativeExpenseCategoryRepository;
    private AdministrativeExpenseRepository administrativeExpenseRepository;
    private EmployeeRepository employeeRepository;

    @Override
    public List<AdministrativeExpenseCategoryResponseDto> getAllCategories() {

        return administrativeExpenseCategoryRepository.findAll()
                .stream().map(AdministrativeExpenseCategoryMapper::mapToAdministrativeExpenseCategoryResponseDto)
                .toList();
    }

    @Override
    public Integer createNewCategory(String categoryName, String username) {
        if (categoryName == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category name cannot be blank");
        }
        String normalizedCategoryName = categoryName.trim();
        if (normalizedCategoryName.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category name cannot be blank");
        }
        if(administrativeExpenseCategoryRepository.existsByCategoryName(normalizedCategoryName)){
            throw new ResourceExistException("Category already exists");
        }
        AdministrativeExpenseCategory newCategory = new AdministrativeExpenseCategory();

        newCategory.setCategoryName(normalizedCategoryName);
        newCategory.setCreatedEmployee(employeeRepository.findByEmail(username));

        return administrativeExpenseCategoryRepository.save(newCategory).getId();
    }

    @Override
    public void deleteCategory(Integer categoryId) {
        if (!administrativeExpenseCategoryRepository.existsById(categoryId)) {
            throw new ResourceNotFoundException("Administrative expense category not found");
        }
        if (administrativeExpenseRepository.existsByAdministrativeExpenseCategory_Id(categoryId)) {
            throw new ResourceExistException(
                    "This category is used by existing expenses and cannot be deleted"
            );
        }
        administrativeExpenseCategoryRepository.deleteById(categoryId);
    }
}
