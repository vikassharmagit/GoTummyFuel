package com.gotummyfuel.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.util.EnumSet;
import java.util.Set;

@Entity
@Table(name = "menu_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MenuItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String itemCode;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column
    private Integer calories;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @JsonIgnore
    private byte[] photoData;

    @JsonIgnore
    @Column(length = 32)
    private String photoContentType;

    @Column
    private String category = "General";

    @ElementCollection(fetch = FetchType.EAGER, targetClass = DayOfWeek.class)
    @CollectionTable(name = "menu_item_available_days", joinColumns = @JoinColumn(name = "menu_item_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "day_of_week", nullable = false)
    private Set<DayOfWeek> availableDays = EnumSet.allOf(DayOfWeek.class);

    @Column(nullable = false)
    private Boolean active = true;

    @JsonProperty("photoUrl")
    public String getPhotoUrl() {
        return photoData == null || id == null ? null : "/api/public/menu/" + id + "/photo";
    }
}
