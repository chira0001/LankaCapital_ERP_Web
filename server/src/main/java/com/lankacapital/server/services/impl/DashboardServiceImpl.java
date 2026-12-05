package com.lankacapital.server.services.impl;

import com.lankacapital.server.dtos.FinancialDashboardDto;
import com.lankacapital.server.queryProjectors.TotalIncomeProjection;
import com.lankacapital.server.repositories.*;
import com.lankacapital.server.services.DashboardService;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
//@AllArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private final LoanRepository loanRepository;
    private final AdministrativeExpenseRepository administrativeExpenseRepository;

    @Override
    public FinancialDashboardDto getFinancialDashboard() {

        FinancialDashboardDto dto = new FinancialDashboardDto();

        // total income = interest + document charges
        TotalIncomeProjection incomeProjection = loanRepository.fetchTotalIncome();
        dto.setTotalIncome(incomeProjection.getTotDocumentCharge().add(incomeProjection.getTotInterestIncome()));

        // total expense = administrative expenses
        dto.setTotalExpense(administrativeExpenseRepository.fetchTotalAdminExpenses());

        // net profit = income - expense
        dto.setNetProfit(incomeProjection.getTotDocumentCharge().add(incomeProjection.getTotInterestIncome()).subtract(administrativeExpenseRepository.fetchTotalAdminExpenses()));

        // net worth = (income + capital) - expense


        return dto;
    }
}