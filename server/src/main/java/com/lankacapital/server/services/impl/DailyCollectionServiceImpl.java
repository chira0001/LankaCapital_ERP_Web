package com.lankacapital.server.services.impl;

import com.lankacapital.server.dtos.*;
import com.lankacapital.server.dtos.AdminDto.AdminDailyCollectionResponseDto;
import com.lankacapital.server.dtos.AdminDto.AdminDailyCollectionOfficerDto;
import com.lankacapital.server.dtos.AdminDto.DailyCollectionRequestDto;
import com.lankacapital.server.dtos.Common.PageResponse;
import com.lankacapital.server.entities.DailyCollection;
import com.lankacapital.server.entities.Employee;
import com.lankacapital.server.entities.Loan;
import com.lankacapital.server.enums.LoanStatus;
import com.lankacapital.server.enums.LoanType;
import com.lankacapital.server.exceptions.ResourceExistException;
import com.lankacapital.server.exceptions.ResourceNotFoundException;
import com.lankacapital.server.mappers.DailyCollectionMapper;
import com.lankacapital.server.repositories.*;
import com.lankacapital.server.services.DailyCollectionService;
import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@AllArgsConstructor
public class DailyCollectionServiceImpl implements DailyCollectionService {

    private final DailyCollectionRepository dailyCollectionRepository;
    private final LoanRepository loanRepository;
    private final EmployeeRepository employeeRepository;

    @Override
    public PageResponse<DailyCollectionResponseDto> getLoanCollectionDetailsByFileNumber(
            String fileNumber,
            int page,
            int size
    ) {
        int normalizedPage = Math.max(page, 1);
        int normalizedSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(normalizedPage - 1, normalizedSize);
        Page<DailyCollection> collections =
                dailyCollectionRepository.findByLoanFileNumberOrderByInstallmentNumberDescPaidAtDescIdDesc(
                        fileNumber,
                        pageable
                );

        if (collections.getTotalElements() == 0) {
            throw new ResourceNotFoundException("Loan " + fileNumber + " does not contain any collection");
        }

        Page<DailyCollectionResponseDto> dtoPage =
                collections.map(DailyCollectionMapper::mapToDailyCollectionResponseDto);
        return PageResponse.from(dtoPage, normalizedPage);
    }

    @Override
    public BigDecimal getTodayCollection() {

        LocalDate today = LocalDate.now();

        LocalDateTime start = today.atStartOfDay();
        LocalDateTime end = today.plusDays(1).atStartOfDay().minusNanos(1);

        return dailyCollectionRepository.sumPaidAmountByPaidAtBetween(start, end);
    }

    @Override
    public BigDecimal getWeeklyCollection() {

        LocalDate today = LocalDate.now();

        LocalDateTime start = today.minusDays(6).atStartOfDay();
        LocalDateTime end = today.plusDays(1).atStartOfDay().minusNanos(1);

        return dailyCollectionRepository.sumPaidAmountByPaidAtBetween(start, end);
    }

    @Override
    public List<DailyCollectionDto> getAllCollections() {

        List<DailyCollection> collections = dailyCollectionRepository.findAll();

        List<DailyCollectionDto> dtoList = new ArrayList<>();

        for (DailyCollection collection : collections) {

            DailyCollectionDto dto = new DailyCollectionDto();

            dto.setFileNumber(collection.getLoan().getFileNumber());

            dto.setCustomerName(
                    collection.getLoan().getCustomer().getName()
            );

            dto.setOfficerName(
                    collection.getEmployee().getFirstName()
                            + " "
                            + collection.getEmployee().getLastName()
            );

            dto.setInstallmentNumber(
                    collection.getInstallmentNumber()
            );

            dto.setPaidAmount(
                    collection.getPaidAmount()
            );

            dto.setDueAmount(
                    collection.getDueAmount()
            );

            dto.setPaidAt(
                    collection.getPaidAt()
            );

            dtoList.add(dto);
        }

        return dtoList;
    }

    @Override
    public List<AdminDailyCollectionOfficerDto> getDailyCollections(
            DailyCollectionRequestDto dailyCollectionRequestDto,
            int size
    ) {
        int normalizedSize = Math.min(Math.max(size, 1), 100);
        DateRange dateRange = dateRange(dailyCollectionRequestDto);
        Pageable firstPage = dailyCollectionPage(1, normalizedSize);

        return dailyCollectionRepository.findOfficersWithCollectionsBetween(
                        dateRange.start(),
                        dateRange.end()
                ).stream()
                .map(officer -> {
                    Page<DailyCollection> collections =
                            dailyCollectionRepository.findDetailedByEmployee_IdAndPaidAtBetween(
                                    officer.getOfficerId(),
                                    dateRange.start(),
                                    dateRange.end(),
                                    firstPage
                            );
                    AdminDailyCollectionOfficerDto dto = new AdminDailyCollectionOfficerDto();
                    dto.setOfficerId(officer.getOfficerId());
                    dto.setFirstName(officer.getFirstName());
                    dto.setLastName(officer.getLastName());
                    dto.setEmail(officer.getEmail());
                    dto.setCollections(PageResponse.from(
                            collections.map(DailyCollectionMapper::mapToAdminDailyCollectionResponseDto),
                            1
                    ));
                    return dto;
                })
                .toList();
    }

    @Override
    public PageResponse<AdminDailyCollectionResponseDto> getDailyCollectionsByOfficer(
            DailyCollectionRequestDto dailyCollectionRequestDto,
            Long officerId,
            int page,
            int size
    ) {
        DateRange dateRange = dateRange(dailyCollectionRequestDto);
        int normalizedPage = Math.max(page, 1);
        Pageable pageable = dailyCollectionPage(normalizedPage, Math.min(Math.max(size, 1), 100));
        Page<DailyCollection> collections =
                dailyCollectionRepository.findDetailedByEmployee_IdAndPaidAtBetween(
                        officerId,
                        dateRange.start(),
                        dateRange.end(),
                        pageable
                );

        return PageResponse.from(
                collections.map(DailyCollectionMapper::mapToAdminDailyCollectionResponseDto),
                normalizedPage
        );
    }

    private DateRange dateRange(DailyCollectionRequestDto request) {
        LocalDate start = LocalDate.parse(request.getStartDate());
        LocalDate end = LocalDate.parse(request.getEndDate());
        return new DateRange(
                start.atStartOfDay(),
                end.plusDays(1).atStartOfDay().minusNanos(1)
        );
    }

    private Pageable dailyCollectionPage(int page, int size) {
        return PageRequest.of(
                page - 1,
                size,
                Sort.by(Sort.Direction.DESC, "paidAt").and(Sort.by(Sort.Direction.DESC, "id"))
        );
    }

    private record DateRange(LocalDateTime start, LocalDateTime end) {}

//    @Override
//    public DailyCollectionSummaryDto getDailyCollectionSummary(LocalDate date) {
//
//        LocalDateTime start = date.atStartOfDay();
//        LocalDateTime end = date.plusDays(1).atStartOfDay();
//
//        List<DailyCollection> list =
//                dailyCollectionRepository.findByPaidAtBetween(start, end);
//
//        BigDecimal total = list.stream()
//                .map(DailyCollection::getPaidAmount)
//                .reduce(BigDecimal.ZERO, BigDecimal::add);
//
//        DailyCollectionSummaryDto dto = new DailyCollectionSummaryDto();
//
//        dto.setDate(date.toString());
//        dto.setTotalCollected(total);
//        dto.setTotalTransactions(list.size());
//
//        if (!list.isEmpty() && list.get(0).getEmployee() != null) {
//            dto.setOfficerName(
//                    list.get(0).getEmployee().getFirstName()
//            );
//        }
//
//        return dto;
//    }

    @Transactional
    @Override
    public String syncDailyCollection(String username, CollectionSyncDto collectionSyncDto) {
        DailyCollection collection = DailyCollectionMapper.mapToSync(collectionSyncDto);

        Employee authEmployee = employeeRepository.findByEmail(username);
        if (authEmployee == null) {
            throw new ResourceNotFoundException("Employee not found with verification");
        }
        collection.setEmployee(authEmployee);

        Loan loan = loanRepository.findByFileNumber(collectionSyncDto.getFileNumber())
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found"));

        if (loan.getStatus() != LoanStatus.APPROVED) {
            throw new ResourceExistException("This loan is currently: " + loan.getStatus());
        }
        collection.setLoan(loan);

        BigDecimal incomingDueAmount = collectionSyncDto.getDueAmount() != null
                ? collectionSyncDto.getDueAmount()
                : BigDecimal.ZERO;

        Optional<DailyCollection> lastDailyCollection =
                dailyCollectionRepository.findFirstByLoan_FileNumberOrderByInstallmentNumberDesc(loan.getFileNumber());

        if (lastDailyCollection.isPresent()
                && Objects.equals(lastDailyCollection.get().getInstallmentNumber(), collectionSyncDto.getInstallmentNumber())) {

            dailyCollectionRepository
                    .findFirstByLoan_IdAndInstallmentNumberOrderByPaidAtAsc(loan.getId(), collectionSyncDto.getInstallmentNumber())
                    .ifPresent(firstCollection -> {
                        BigDecimal currentDue = firstCollection.getDueAmount() != null
                                ? firstCollection.getDueAmount()
                                : BigDecimal.ZERO;

                        firstCollection.setDueAmount(incomingDueAmount);
                        dailyCollectionRepository.save(firstCollection);
                    });

            collection.setDueAmount(BigDecimal.ZERO);
        } else {
            collection.setDueAmount(incomingDueAmount);
        }

        DailyCollection saved = dailyCollectionRepository.save(collection);
        return saved.getId().toString();
    }

    @Override
    @Transactional
    public DailyCollection addDailyCollection(String username, CollectionRequestDto collectionDto) {
        Employee employee = Optional.ofNullable(employeeRepository.findByEmail(username))
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found for username: " + username));

        Loan loan = loanRepository.findByFileNumber(collectionDto.getFileNumber())
                .orElseThrow(() -> new ResourceNotFoundException("No loan found for file number: " + collectionDto.getFileNumber()));

        if (loan.getStatus() != LoanStatus.APPROVED) {
            throw new ResourceExistException("This loan is currently: " + loan.getStatus());
        }

        dailyCollectionRepository.findFirstByLoan_FileNumberOrderByInstallmentNumberDesc(loan.getFileNumber())
                .ifPresent(lastCollection -> {
                    if (lastCollection.getInstallmentNumber() > collectionDto.getInstallmentNumber()) {
                        throw new ResourceExistException("Invalid installment number: " + collectionDto.getInstallmentNumber());
                    }
                });

        List<DailyCollection> collections = dailyCollectionRepository.findDailyCollectionByLoan_Id(loan.getId());

        BigDecimal currentPayment = Optional.ofNullable(collectionDto.getPaidAmount()).orElse(BigDecimal.ZERO);

        BigDecimal totalPaidAmount = collections.stream()
                .map(DailyCollection::getPaidAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalLoan = totalPaidAmount.add(currentPayment);

        boolean isFinalInstallment = Objects.equals(loan.getInstallment(), collectionDto.getInstallmentNumber());
        boolean isFullyPaid = totalLoan.compareTo(loan.getAmount()) >= 0;

        if (isFinalInstallment && !isFullyPaid) {
            throw new ResourceExistException("Cannot close loan: Total paid amount (" + totalLoan + ") is less than required loan amount (" + loan.getAmount() + ")");
        }

        if (isFullyPaid) {
            loan.setUpdateStatus(loan.getUpdateStatus() + 1);
            loan.setStatus(LoanStatus.COMPLETED);
            loan.setCompletedAt(LocalDateTime.now());
            loanRepository.save(loan);
        }

        int maxInstallment = collections.stream()
                .map(DailyCollection::getInstallmentNumber)
                .filter(Objects::nonNull)
                .max(Integer::compareTo)
                .orElse(0);

        DailyCollection collection = DailyCollectionMapper.mapToDailyCollection(collectionDto);

        BigDecimal clientDueAmount = collectionDto.getDueAmount() != null
                ? collectionDto.getDueAmount()
                : BigDecimal.ZERO;

        if (maxInstallment != 0 && maxInstallment == collectionDto.getInstallmentNumber()) {
            DailyCollection earliestCollection = collections.stream()
                    .filter(c -> c.getInstallmentNumber() != null && c.getInstallmentNumber().equals(maxInstallment))
                    .filter(c -> c.getPaidAt() != null)
                    .min(Comparator.comparing(DailyCollection::getPaidAt))
                    .orElse(null);

            if (earliestCollection != null) {
                earliestCollection.setDueAmount(clientDueAmount);

                long currentStatus = earliestCollection.getUpdateStatus() != null
                        ? earliestCollection.getUpdateStatus()
                        : 0L;
                earliestCollection.setUpdateStatus(currentStatus + 1L);

                dailyCollectionRepository.save(earliestCollection);
            }

            collection.setDueAmount(BigDecimal.ZERO);

        } else {
            collection.setDueAmount(clientDueAmount);
        }

        collection.setEmployee(employee);
        collection.setLoan(loan);

        return dailyCollectionRepository.save(collection);
    }

    @Override
    public List<CollectionResDto> manageCollections(String username, List<CollectionReqDto> collectionReqDto) {
        Employee employee = employeeRepository.findByEmail(username);
        if (employee == null) {
            throw new ResourceNotFoundException("Employee not found with verification");
        }

        if (collectionReqDto == null || collectionReqDto.isEmpty()) {
            return Collections.emptyList();
        }

        List<CollectionResDto> dtoList = new ArrayList<>();
        for (CollectionReqDto dto : collectionReqDto) {
            Optional<Loan> loan = loanRepository.findByFileNumber(dto.getFileNumber());
            if (loan.isEmpty()) {
                continue;
            }

            List<DailyCollection> collections = dailyCollectionRepository.findDailyCollectionByLoan_Id(loan.get().getId());
            if (collections == null || collections.isEmpty()) {
                continue;
            }

            DailyCollection latestPaidCollection = collections.stream()
                    .filter(c -> c != null && c.getPaidAt() != null)
                    .max(Comparator.comparing(DailyCollection::getPaidAt))
                    .orElse(null);

            if (latestPaidCollection == null || latestPaidCollection.getPaidAt() == null) {
                continue;
            }

            if (dto.getPaidAt() != null && !latestPaidCollection.getPaidAt().isAfter(dto.getPaidAt())) {
                continue;
            }

            DailyCollection lastInstallmentCollection = collections.stream()
                    .filter(Objects::nonNull)
                    .max(Comparator.comparing(
                            DailyCollection::getInstallmentNumber,
                            Comparator.nullsFirst(Comparator.naturalOrder())
                    ))
                    .orElse(latestPaidCollection);

            BigDecimal totalDueAmount = collections.stream()
                    .filter(Objects::nonNull)
                    .map(DailyCollection::getDueAmount)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal totalPaidAmount = collections.stream()
                    .filter(Objects::nonNull)
                    .map(DailyCollection::getPaidAmount)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            Integer installmentNo = lastInstallmentCollection.getInstallmentNumber();

            BigDecimal latestDueAmount = collections.stream()
                    .filter(Objects::nonNull)
                    .filter(c -> Objects.equals(
                            c.getInstallmentNumber(),
                            installmentNo
                    ))
                    .map(DailyCollection::getDueAmount)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal scaledDueAmount = totalDueAmount.setScale(2, RoundingMode.HALF_UP);
            BigDecimal scaledTotalPaid = totalPaidAmount.setScale(2, RoundingMode.HALF_UP);
            BigDecimal scaledLatestDueAmount = latestDueAmount.setScale(2, RoundingMode.HALF_UP);

            CollectionResDto collectionResDto = new CollectionResDto();
            collectionResDto.setDueAmount(scaledDueAmount.doubleValue());
            collectionResDto.setTotalPaid(scaledTotalPaid.doubleValue());
            collectionResDto.setInstallmentNo(lastInstallmentCollection.getInstallmentNumber());
            collectionResDto.setFileNumber(loan.get().getFileNumber());
            collectionResDto.setPaidAt(latestPaidCollection.getPaidAt());
            collectionResDto.setLastDueAmount(scaledLatestDueAmount.doubleValue());

            dtoList.add(collectionResDto);
        }
        return dtoList;
    }

    @Override
    public List<LoanStatusDto> getLoanStatus(String username, LoanAsyncDto fileNumbers) {
        Employee employee = employeeRepository.findByEmail(username);
        if (employee == null) {
            throw new ResourceNotFoundException("Employee not found with verification");
        }

        List<LoanWeeklySummaryProjection> summaryRows = dailyCollectionRepository
                .findWeeklyMaxInstallmentSummary(LoanType.WEEKLY.name(), fileNumbers.getId());

        List<LoanStatusDto> list = new ArrayList<>();
        for (LoanWeeklySummaryProjection row : summaryRows) {
            LoanStatusDto dto = new LoanStatusDto();
            dto.setFileNumber(row.getFileNumber());
            dto.setPaidAmount(row.getPaidAmount());
            dto.setInstallmentNo(row.getInstallmentNo());
            dto.setLastPaidAt(row.getStartedAt());

            list.add(dto);
        }
        return list;
    }
}