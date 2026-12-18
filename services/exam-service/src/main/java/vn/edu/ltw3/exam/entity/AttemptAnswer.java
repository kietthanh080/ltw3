package vn.edu.ltw3.exam.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "attempt_answers")
public class AttemptAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "attempt_id", nullable = false)
    private Long attemptId;

    @Column(name = "question_id", nullable = false, length = 36, columnDefinition = "CHAR(36)")
    private String questionId;

    @Column(name = "section_tag", length = 150)
    private String sectionTag;

    @Column(name = "selected_option", length = 50)
    private String selectedOption;

    @Column(name = "is_correct", nullable = false)
    private Boolean isCorrect = false;

    @Column(name = "is_flagged", nullable = false)
    private Boolean isFlagged = false;

    @PrePersist
    protected void initDefaults() {
        if (isCorrect == null) {
            isCorrect = false;
        }
        if (isFlagged == null) {
            isFlagged = false;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getAttemptId() { return attemptId; }
    public void setAttemptId(Long attemptId) { this.attemptId = attemptId; }
    public String getQuestionId() { return questionId; }
    public void setQuestionId(String questionId) { this.questionId = questionId; }
    public String getSectionTag() { return sectionTag; }
    public void setSectionTag(String sectionTag) { this.sectionTag = sectionTag; }
    public String getSelectedOption() { return selectedOption; }
    public void setSelectedOption(String selectedOption) { this.selectedOption = selectedOption; }
    public Boolean getIsCorrect() { return isCorrect; }
    public void setIsCorrect(Boolean isCorrect) { this.isCorrect = isCorrect; }
    public Boolean getIsFlagged() { return isFlagged; }
    public void setIsFlagged(Boolean isFlagged) { this.isFlagged = isFlagged; }
}
