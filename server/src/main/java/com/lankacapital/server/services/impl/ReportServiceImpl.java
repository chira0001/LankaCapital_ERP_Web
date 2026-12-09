package com.lankacapital.server.services.impl;

import com.lankacapital.server.dtos.*;
import com.lankacapital.server.entities.DailyCollection;
import com.lankacapital.server.mappers.EmployeeMapper;
import com.lankacapital.server.repositories.DailyCollectionRepository;
import org.springframework.transaction.annotation.Transactional;
import com.lankacapital.server.services.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final DailyCollectionRepository dailyCollectionRepository;

    @Override
    @Transactional
    public List<DailyCollectionResponseDto> getDailyCollectionDetails(LocalDate date) {

        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay();

        List<DailyCollection> list =
                dailyCollectionRepository.findByPaidAtBetween(start, end);

        return list.stream().map(c -> {

            DailyCollectionResponseDto dto = new DailyCollectionResponseDto();

            dto.setId(c.getId());
            dto.setInstallmentNumber(c.getInstallmentNumber());
            dto.setPaidAmount(c.getPaidAmount());
            dto.setPaidAt(c.getPaidAt());

            dto.setEmployee(
                    c.getEmployee() != null ? EmployeeMapper.mapToEmployeeResponseDto(c.getEmployee()) : null
            );

            dto.setFileNumber(
                    c.getLoan() != null ? c.getLoan().getFileNumber() : null
            );

            return dto;

        }).toList();
    }

    @Override
    @Transactional
    public DailyCollectionSummaryDto getDailyCollectionSummary(LocalDate date) {

        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay();

        List<DailyCollection> list =
                dailyCollectionRepository.findByPaidAtBetween(start, end);

        BigDecimal total = list.stream()
                .map(DailyCollection::getPaidAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        DailyCollectionSummaryDto dto = new DailyCollectionSummaryDto();

        dto.setDate(date.toString());
        dto.setTotalCollected(total);
        dto.setTotalTransactions(list.size());

        if (!list.isEmpty() && list.get(0).getEmployee() != null) {
            dto.setOfficerName(list.get(0).getEmployee().getFirstName());
        }

        return dto;
    }
}