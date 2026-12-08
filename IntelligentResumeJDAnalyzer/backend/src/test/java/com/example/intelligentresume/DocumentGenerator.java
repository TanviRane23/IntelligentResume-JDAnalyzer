package com.example.intelligentresume;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;

import java.io.File;
import java.io.FileOutputStream;

public class DocumentGenerator {

    public static void main(String[] args) throws Exception {
        File dir = new File("test_documents");
        if (!dir.exists()) dir.mkdirs();

        // 1. Full Comprehensive Resume (PDF) - Skills, Education, Experience, Projects, Certifications
        try (PDDocument doc = new PDDocument()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 14);
                cs.newLineAtOffset(50, 780);
                cs.showText("Aarav Sharma - Senior Full Stack Engineer");
                
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -22);
                cs.showText("Summary: Experienced Engineer with 6+ years specializing in Java, Spring Boot, MySQL, and React.");

                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 11);
                cs.newLineAtOffset(0, -20);
                cs.showText("Skills");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -15);
                cs.showText("Java, Spring Boot, React, MySQL, Docker, Kubernetes, AWS, Git, REST API, Problem Solving");

                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 11);
                cs.newLineAtOffset(0, -20);
                cs.showText("Experience");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -15);
                cs.showText("Senior Software Engineer at TechCorp Inc. (Jan 2021 - Present)");
                cs.newLineAtOffset(0, -13);
                cs.showText("Architected and built microservices using Spring Boot and MySQL.");
                cs.newLineAtOffset(0, -15);
                cs.showText("Software Developer at Infosys Solutions (Jul 2018 - Dec 2020)");
                cs.newLineAtOffset(0, -13);
                cs.showText("Developed responsive enterprise dashboards using React and REST API.");

                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 11);
                cs.newLineAtOffset(0, -20);
                cs.showText("Education");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -15);
                cs.showText("Bachelor of Technology in Computer Science, Indian Institute of Technology, 2018");

                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 11);
                cs.newLineAtOffset(0, -20);
                cs.showText("Projects");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -15);
                cs.showText("Project Name: Intelligent Resume Analyzer");
                cs.newLineAtOffset(0, -13);
                cs.showText("Technologies: React, Spring Boot, MySQL, Docker");
                cs.newLineAtOffset(0, -13);
                cs.showText("URL: https://github.com/aarav/resume-analyzer");
                cs.newLineAtOffset(0, -13);
                cs.showText("Description: Full stack platform for deterministic parser and skill gap matching.");

                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 11);
                cs.newLineAtOffset(0, -20);
                cs.showText("Certifications");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -15);
                cs.showText("AWS Certified Solutions Architect - Amazon Web Services (2022)");
                cs.newLineAtOffset(0, -13);
                cs.showText("Credential ID: AWS-789012");
                cs.newLineAtOffset(0, -13);
                cs.showText("URL: https://aws.amazon.com/verification/789012");

                cs.endText();
            }
            doc.save(new File(dir, "phase7_full_resume.pdf"));
        }

        // 2. Variations Resume (PDF) - Tests alias mapping (JS, TS, ReactJS, SpringBoot, K8s, Postgres, etc.)
        try (PDDocument doc = new PDDocument()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 14);
                cs.newLineAtOffset(50, 780);
                cs.showText("Vikram Patel - Cloud & Frontend Engineer");

                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 11);
                cs.newLineAtOffset(0, -25);
                cs.showText("Technical Skills");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -15);
                cs.showText("JS, TS, ReactJS, SpringBoot, K8s, Postgres, CI/CD, Tailwind");

                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 11);
                cs.newLineAtOffset(0, -25);
                cs.showText("Work Experience");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -15);
                cs.showText("Google | Senior Cloud Architect | 2022 - Present");
                cs.newLineAtOffset(0, -13);
                cs.showText("Designed automated Kubernetes clusters and modern web apps.");

                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 11);
                cs.newLineAtOffset(0, -25);
                cs.showText("Education");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -15);
                cs.showText("Master of Science in Information Technology, Stanford University, 2022");

                cs.endText();
            }
            doc.save(new File(dir, "phase7_variations_resume.pdf"));
        }

        // 3. Key-Value Resume (PDF) - Explicit structured Key: Value lines
        try (PDDocument doc = new PDDocument()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 14);
                cs.newLineAtOffset(50, 780);
                cs.showText("Rohan Verma - Systems Developer");

                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                cs.newLineAtOffset(0, -25);
                cs.showText("Skills: Python, SQL, MongoDB, Redis, Docker, Linux, C++");

                cs.newLineAtOffset(0, -25);
                cs.showText("Degree: MCA");
                cs.newLineAtOffset(0, -14);
                cs.showText("Field: Computer Applications");
                cs.newLineAtOffset(0, -14);
                cs.showText("Institution: Delhi University");
                cs.newLineAtOffset(0, -14);
                cs.showText("Graduation Year: 2020");

                cs.newLineAtOffset(0, -25);
                cs.showText("Company: Amazon India");
                cs.newLineAtOffset(0, -14);
                cs.showText("Role: Software Development Engineer");
                cs.newLineAtOffset(0, -14);
                cs.showText("Duration: Jan 2020 - Dec 2023");
                cs.newLineAtOffset(0, -14);
                cs.showText("Description: Built scalable telemetry pipelines.");

                cs.newLineAtOffset(0, -25);
                cs.showText("Project Name: Cloud Telemetry Agent");
                cs.newLineAtOffset(0, -14);
                cs.showText("Technologies: Python, Redis, Docker");
                cs.newLineAtOffset(0, -14);
                cs.showText("URL: https://github.com/rohan/cloud-agent");
                cs.newLineAtOffset(0, -14);
                cs.showText("Description: Lightweight system metric collector.");

                cs.newLineAtOffset(0, -25);
                cs.showText("Certification Name: Certified Kubernetes Administrator");
                cs.newLineAtOffset(0, -14);
                cs.showText("Issuing Organization: CNCF");
                cs.newLineAtOffset(0, -14);
                cs.showText("Issue Date: 2023");
                cs.newLineAtOffset(0, -14);
                cs.showText("Credential ID: CKA-112233");
                cs.newLineAtOffset(0, -14);
                cs.showText("URL: https://www.cncf.io/verify/112233");

                cs.endText();
            }
            doc.save(new File(dir, "phase7_keyvalue_resume.pdf"));
        }

        // 4. Missing Sections Resume (DOCX) - Only Skills & Education (Zero Experience, Projects, Certifications)
        try (XWPFDocument docx = new XWPFDocument()) {
            XWPFParagraph p1 = docx.createParagraph();
            XWPFRun r1 = p1.createRun();
            r1.setBold(true);
            r1.setFontSize(14);
            r1.setText("Neha Gupta - Entry Level Developer");

            XWPFParagraph p2 = docx.createParagraph();
            XWPFRun r2 = p2.createRun();
            r2.setBold(true);
            r2.setText("Skills");

            XWPFParagraph p3 = docx.createParagraph();
            XWPFRun r3 = p3.createRun();
            r3.setText("Java, HTML, CSS, SQL, Git");

            XWPFParagraph p4 = docx.createParagraph();
            XWPFRun r4 = p4.createRun();
            r4.setBold(true);
            r4.setText("Education");

            XWPFParagraph p5 = docx.createParagraph();
            XWPFRun r5 = p5.createRun();
            r5.setText("B.Tech in Information Technology, Pune University, 2024");

            try (FileOutputStream fos = new FileOutputStream(new File(dir, "phase7_missing_sections.docx"))) {
                docx.write(fos);
            }
        }

        System.out.println("Generated all Phase 7 test documents in " + dir.getAbsolutePath());
    }
}
