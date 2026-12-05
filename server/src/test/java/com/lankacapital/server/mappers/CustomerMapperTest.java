package com.lankacapital.server.mappers;

import com.lankacapital.server.dtos.CustomerResponseDto;
import com.lankacapital.server.entities.Customer;
import com.lankacapital.server.entities.Loan;
import com.lankacapital.server.enums.LoanType;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class CustomerMapperTest {
    @Test
    void mapsCustomerLoansWithDetailsNeededByLoanPaymentPanel() {
        Customer customer = new Customer();
        customer.setNic("123456789V");
        customer.setName("Test Customer");

        Loan loan = new Loan();
        loan.setId(42L);
        loan.setFileNumber("LCE368");
        loan.setCustomer(customer);
        loan.setAmount(new BigDecimal("100000.00"));
        loan.setInterestRate(16.0);
        loan.setInstallment(60);
        loan.setDocumentCharge(new BigDecimal("100.00"));
        loan.setLoanType(LoanType.WEEKLY);
        customer.setLoans(List.of(loan));

        CustomerResponseDto result = CustomerMapper.mapToCustomerResponseDto(customer);
        var mappedLoan = result.getLoans().getFirst();

        assertEquals(42L, mappedLoan.getId());
        assertEquals("LCE368", mappedLoan.getFileNumber());
        assertEquals("WEEKLY", mappedLoan.getLoanType());
        assertEquals(60, mappedLoan.getNoOfInstallments());
        assertEquals(new BigDecimal("1933.33"), mappedLoan.getInstallmentValue());
    }
}
