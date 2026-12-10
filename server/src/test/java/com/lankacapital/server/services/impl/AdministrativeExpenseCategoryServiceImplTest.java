package com.lankacapital.server.services.impl;

import com.lankacapital.server.exceptions.ResourceExistException;
import com.lankacapital.server.repositories.AdministrativeExpenseCategoryRepository;
import com.lankacapital.server.repositories.AdministrativeExpenseRepository;
import com.lankacapital.server.repositories.EmployeeRepository;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AdministrativeExpenseCategoryServiceImplTest {
    private final AdministrativeExpenseCategoryRepository categoryRepository =
            mock(AdministrativeExpenseCategoryRepository.class);
    private final AdministrativeExpenseRepository expenseRepository =
            mock(AdministrativeExpenseRepository.class);
    private final EmployeeRepository employeeRepository = mock(EmployeeRepository.class);
    private final AdministrativeExpenseCategoryServiceImpl service =
            new AdministrativeExpenseCategoryServiceImpl(
                    categoryRepository,
                    expenseRepository,
                    employeeRepository
            );

    @Test
    void refusesToDeleteCategoryUsedByExpenses() {
        when(categoryRepository.existsById(3)).thenReturn(true);
        when(expenseRepository.existsByAdministrativeExpenseCategory_Id(3)).thenReturn(true);

        assertThrows(ResourceExistException.class, () -> service.deleteCategory(3));

        verify(categoryRepository, never()).deleteById(3);
    }

    @Test
    void deletesUnusedCategory() {
        when(categoryRepository.existsById(4)).thenReturn(true);
        when(expenseRepository.existsByAdministrativeExpenseCategory_Id(4)).thenReturn(false);

        service.deleteCategory(4);

        verify(categoryRepository).deleteById(4);
    }
}
