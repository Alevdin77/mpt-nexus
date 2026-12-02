package ru.mpt.nexus.users;

import jakarta.persistence.*;

@Entity
@Table(name = "nexus_users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false)
    public String name;
    @Column(nullable = false, unique = true)
    public String email;
    @Column(nullable = false)
    public String password;
    @Column(nullable = false)
    public String role;
    @Column(nullable = false)
    public String groupName;

    protected User() {}
    public User(String name, String email, String password, String role, String groupName) {
        this.name = name; this.email = email; this.password = password;
        this.role = role; this.groupName = groupName;
    }
}
