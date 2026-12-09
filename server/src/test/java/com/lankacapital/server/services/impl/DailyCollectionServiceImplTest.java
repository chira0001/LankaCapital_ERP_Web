package com.lankacapital.server.services.impl;

import com.lankacapital.server.dtos.AdminDto.DailyCollectionRequestDto;
import com.lankacapital.server.dtos.Common.PageResponse;
import com.lankacapital.server.dtos.DailyCollectionResponseDto;
import com.lankacapital.server.entities.DailyCollection;
import com.lankacapital.server.repositories.DailyCollectionRepository;
import com.lankacapital.server.repositories.EmployeeRepository;
import com.lankacapital.server.repositories.LoanRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DailyCollectionServiceImplTest {

    @Test
    void loanCollectionHistoryUsesDatabasePagination() {
        DailyCollectionRepository dailyCollectionRepository = mock(DailyCollectionRepository.class);
        DailyCollectionServiceImpl service = new DailyCollectionServiceImpl(
                dailyCollectionRepository,
                mock(LoanRepository.class),
                mock(EmployeeRepository.class)
        );
        Pageable databasePage = PageRequest.of(1, 5);
        when(dailyCollectionRepository.findByLoanFileNumberOrderByInstallmentNumberDescPaidAtDescIdDesc(
                eq("LN-100"),
                any(Pageable.class)
        )).thenReturn(new PageImpl<>(List.of(), databasePage, 11));

        PageResponse<DailyCollectionResponseDto> response =
                service.getLoanCollectionDetailsByFileNumber("LN-100", 2, 5);

        assertEquals(2, response.getPage());
        assertEquals(5, response.getSize());
        assertEquals(11, response.getTotalElements());
        assertEquals(3, response.getTotalPages());
        verify(dailyCollectionRepository)
                .findByLoanFileNumberOrderByInstallmentNumberDescPaidAtDescIdDesc("LN-100", databasePage);
    }

    @Test
    void adminDailyCollectionsReturnsFirstDatabasePageForEachOfficer() {
        DailyCollectionRepository dailyCollectionRepository = mock(DailyCollectionRepository.class);
        DailyCollectionServiceImpl service = new DailyCollectionServiceImpl(
                dailyCollectionRepository,
                mock(LoanRepository.class),
                mock(EmployeeRepository.class)
        );
        Pageable databasePage = PageRequest.of(
                0,
                100,
                Sort.by(Sort.Direction.DESC, "paidAt").and(Sort.by(Sort.Direction.DESC, "id"))
        );
        DailyCollectionRepository.OfficerSummaryProjection officer =
                mock(DailyCollectionRepository.OfficerSummaryProjection.class);
        when(officer.getOfficerId()).thenReturn(7L);
        when(officer.getFirstName()).thenReturn("Alex");
        when(officer.getLastName()).thenReturn("Officer");
        when(officer.getEmail()).thenReturn("alex@example.com");
        when(dailyCollectionRepository.findOfficersWithCollectionsBetween(any(), any()))
                .thenReturn(List.of(officer));
        when(dailyCollectionRepository.findDetailedByEmployee_IdAndPaidAtBetween(
                eq(7L),
                any(),
                any(),
                any(Pageable.class)
        ))
                .thenReturn(new PageImpl<>(List.<DailyCollection>of(), databasePage, 101));
        DailyCollectionRequestDto request = new DailyCollectionRequestDto();
        request.setStartDate("2026-01-01");
        request.setEndDate("2026-01-31");

        var response = service.getDailyCollections(request, 500);

        assertEquals(1, response.size());
        assertEquals(7L, response.get(0).getOfficerId());
        assertEquals("Alex", response.get(0).getFirstName());
        assertEquals(1, response.get(0).getCollections().getPage());
        assertEquals(100, response.get(0).getCollections().getSize());
        assertEquals(101, response.get(0).getCollections().getTotalElements());
        assertEquals(2, response.get(0).getCollections().getTotalPages());
        verify(dailyCollectionRepository).findDetailedByEmployee_IdAndPaidAtBetween(
                eq(7L),
                any(),
                any(),
                eq(databasePage)
        );
    }

    @Test
    void adminOfficerPageUsesOfficerSpecificDatabaseQuery() {
        DailyCollectionRepository dailyCollectionRepository = mock(DailyCollectionRepository.class);
        DailyCollectionServiceImpl service = new DailyCollectionServiceImpl(
                dailyCollectionRepository,
                mock(LoanRepository.class),
                mock(EmployeeRepository.class)
        );
        Pageable databasePage = PageRequest.of(
                1,
                5,
                Sort.by(Sort.Direction.DESC, "paidAt").and(Sort.by(Sort.Direction.DESC, "id"))
        );
        when(dailyCollectionRepository.findDetailedByEmployee_IdAndPaidAtBetween(
                eq(7L),
                any(),
                any(),
                any(Pageable.class)
        )).thenReturn(new PageImpl<>(List.<DailyCollection>of(), databasePage, 11));
        DailyCollectionRequestDto request = new DailyCollectionRequestDto();
        request.setStartDate("2026-01-01");
        request.setEndDate("2026-01-31");

        PageResponse<?> response = service.getDailyCollectionsByOfficer(request, 7L, 2, 5);

        assertEquals(2, response.getPage());
        assertEquals(5, response.getSize());
        assertEquals(11, response.getTotalElements());
        assertEquals(3, response.getTotalPages());
        verify(dailyCollectionRepository).findDetailedByEmployee_IdAndPaidAtBetween(
                eq(7L),
                any(),
                any(),
                eq(databasePage)
        );
    }
}
