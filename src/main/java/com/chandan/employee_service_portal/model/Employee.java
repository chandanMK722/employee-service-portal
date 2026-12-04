package com.chandan.employee_service_portal.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

@Document(collection = "employees")
public class Employee {
    @Id 
    private String id;
    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email")
    private String email;
    private String department;
    private String jobTitle;

    public Employee(){
}
    public Employee(String name, String email, String department, String jobTitle) {
        this.name = name;
        this.email = email;
        this.department = department;
        this.jobTitle = jobTitle;
    }
    public String getId(){
        return id;
    }
   
    public String getName(){
        return name;
    }

    public void setName(String name){
        this.name = name;
    }
    

    public String getEmail(){
        return email;
    }

    public void setEmail(String email){
        this.email = email;
    }

    public String getDepartment(){
        return department;
    }

    public void setDepartment(String department){
        this.department = department;
    }

    public String getJobTitle(){
        return jobTitle;
    }

    public void setJobTitle(String jobTitle){
        this.jobTitle = jobTitle;
    }
}
