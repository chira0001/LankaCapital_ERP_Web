package com.lankacapital.server.mappers;

import com.lankacapital.server.dtos.*;
import com.lankacapital.server.entities.Customer;
import lombok.AllArgsConstructor;

import java.util.List;

@AllArgsConstructor
public class CustomerMapper {

    public static Customer mapToCustomer(CustomerRegisterDto customerRegisterDto){
        Customer customer = new Customer();

        customer.setNic(customerRegisterDto.getNic());
        customer.setName(customerRegisterDto.getName());
        customer.setEmail(customerRegisterDto.getEmail());
        customer.setAddress(customerRegisterDto.getAddress());
        customer.setPhoneNumber(customerRegisterDto.getPhoneNumber());
        customer.setBank(customerRegisterDto.getBank());
        customer.setBankAccount(customerRegisterDto.getBankAccount());

        return customer;
    }
    public static CustomerResponseDto mapToCustomerResponseDto(Customer customer) {
        return mapToCustomerResponseDto(customer, true);
    }

    public static CustomerResponseDto mapToCustomerResponseDtoWithoutLoans(Customer customer) {
        return mapToCustomerResponseDto(customer, false);
    }

    private static CustomerResponseDto mapToCustomerResponseDto(
            Customer customer,
            boolean includeLoans
    ) {
        CustomerResponseDto dto = new CustomerResponseDto();

        List<LoanResponseDto> loans = !includeLoans || customer.getLoans() == null ? List.of() :
                customer.getLoans().stream()
                        .map(LoanMapper::mapToLoanResponseDtoWithoutCustomerLoans)
                        .toList();

        dto.setNic(customer.getNic());
        dto.setName(customer.getName());
        dto.setEmail(customer.getEmail());
        dto.setAddress(customer.getAddress());
        dto.setPhoneNumber(customer.getPhoneNumber());
        dto.setLoans(loans);
        dto.setRole(customer.getRole());
        dto.setBank(customer.getBank());
        dto.setBankAccount(customer.getBankAccount());

        return dto;
    }

    public static CustomerResAsyncDto mapToCustomerAsyncDto(Customer customer) {
        CustomerResAsyncDto dto = new CustomerResAsyncDto();
        dto.setNic(customer.getNic());
        dto.setName(customer.getName());
        dto.setEmail(customer.getEmail());
        dto.setAddress(customer.getAddress());
        dto.setPhone_number(customer.getPhoneNumber());
        dto.setUpdate_status(customer.getUpdateStatus());
        return dto;
    }

    public static Customer mapToNewCustomer(CustomerAddDto dto){
        Customer customer = new Customer();

        customer.setNic(dto.getCustomerId());
        customer.setName(dto.getName());
        customer.setEmail(dto.getEmail());
        customer.setAddress(dto.getAddress());
        customer.setPhoneNumber(dto.getPhoneNumber());

        return customer;
    }

    public static String mapToCustomerId(Customer customer){
        return customer.getNic();
    }
}
