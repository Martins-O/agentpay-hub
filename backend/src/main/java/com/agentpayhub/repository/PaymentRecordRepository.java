package com.agentpayhub.repository;

import com.agentpayhub.model.PaymentRecord;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRecordRepository extends JpaRepository<PaymentRecord, Long> {
    List<PaymentRecord> findByProviderAddressIgnoreCase(String providerAddress);

    List<PaymentRecord> findByPayerAddressIgnoreCase(String payerAddress);

    Optional<PaymentRecord> findByTxHashIgnoreCase(String txHash);
}
