package com.example.intelligentresume.repository;

import com.example.intelligentresume.entity.Subscription;
import com.example.intelligentresume.entity.SubscriptionStatus;
import com.example.intelligentresume.entity.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    Optional<Subscription> findByUserId(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Subscription s WHERE s.user.id = :userId")
    Optional<Subscription> findByUserIdForUpdate(@Param("userId") Long userId);

    Optional<Subscription> findFirstByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<Subscription> findFirstByUserIdAndStatusOrderByCreatedAtDesc(Long userId, SubscriptionStatus status);

    Optional<Subscription> findByUser(User user);

    boolean existsByUserId(Long userId);

    List<Subscription> findAllByUserId(Long userId);
}
