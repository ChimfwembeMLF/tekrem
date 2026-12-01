# Tekrem Innovations Rebrand and Project Management Plan

## Goal

Turn the current print-focused Tekrem Creative ERP into **Tekrem Innovation Solutions’ unified internal operating system**. Keep the existing creative, branding, and print workflows, but position them as service lines within a broader technology company.

## 1. Apply the Tekrem Innovations identity

- Replace every placeholder “T” mark with the official Tekrem logo, stored locally in the app rather than loaded from the public website.
- Replace the default browser icon with the official gradient Tekrem mark.
- Rename customer-facing and internal product labels from “Tekrem Creative ERP” to **Tekrem** or **Tekrem Innovation Solutions**, depending on context.
- Replace the charcoal-and-amber palette with the public brand system:
  - Tekrem navy as the primary structural color.
  - Pink-to-indigo brand gradient from the official mark as a restrained accent.
  - White and pale neutral work surfaces for clarity.
  - Accessible status colors for success, warning, blocked, overdue, and critical states.
- Use **Figtree** for the main interface and retain a restrained monospaced font only for codes, references, and technical values.
- Update the public page from print-only messaging to Tekrem’s wider offering: software, ERP solutions, websites and applications, cloud and infrastructure, cybersecurity, managed support, creative services, branding, and print.
- Update the signed-in sidebar, header, authentication page, dashboard language, settings labels, metadata, and empty states so the identity is consistent throughout.
- Preserve existing functionality and mobile behavior while changing presentation and wording.

## 2. Project management foundation

### Project types

Every project will have a service type and a matching workflow template:

- Software / web / mobile development
- ERP implementation and integration
- Cloud and infrastructure
- Cybersecurity and compliance
- Managed IT support
- Consulting and digital transformation
- Branding and creative
- Printing and production
- Hybrid / multi-service engagement

### Core project record

Extend projects with:

- Project type, delivery method, project manager, technical lead, account owner, and delivery team
- Contract value, internal cost budget, billing model, planned hours, and billable hours
- Start date, target date, health, risk level, progress, client, and source quotation
- Repository, staging, production, documentation, and client portal links where relevant
- Tags and flexible service-specific details without forcing print fields onto IT projects

### Delivery structure

```text
Client
└── Project
    ├── Phases / Sprints
    │   ├── Milestones
    │   └── Tasks / Subtasks
    ├── Team assignments
    ├── Time entries
    ├── Risks / Issues / Decisions
    ├── Files and deliverables
    ├── Approvals and change requests
    ├── Comments and activity history
    └── Budget, invoices, and project profitability
```

### Views and daily workflow

- **Portfolio:** all projects with owner, client, type, health, deadline, budget, and progress.
- **Project overview:** health, milestones, next actions, recent activity, financial position, and blockers.
- **Board:** backlog, ready, in progress, review, blocked, and done.
- **Timeline:** phases, milestones, dependencies, and delivery dates.
- **List:** fast filtering and bulk updates across tasks.
- **My work:** each team member’s assigned work, priorities, overdue tasks, and upcoming deadlines.
- **Workload:** capacity versus assigned hours by person and team.
- **Time:** billable/non-billable entries with approval and invoice readiness.

## 3. Service-specific workflows

- **Software:** discovery → requirements → design → development → testing → client acceptance → deployment → warranty/support.
- **ERP implementation:** discovery → process mapping → configuration → migration → training → acceptance → go-live → support.
- **Cloud/infrastructure:** assessment → architecture → procurement → implementation → validation → handover → monitoring.
- **Cybersecurity:** scope → assessment → findings → remediation → retest → report → client sign-off.
- **Managed support:** request/ticket → triage → assignment → resolution → client confirmation, with SLA timers and escalation.
- **Creative/branding:** brief → concepts → internal review → client approval → final assets.
- **Print:** quotation → artwork → approval → production → quality control → dispatch.

## 4. Controls, alerts, and reporting

- Role-based project access for executives, project managers, specialists, finance, sales, production, and clients.
- Notifications for assignment, approaching deadlines, overdue work, blockers, approval requests, change requests, SLA breaches, and budget thresholds.
- Immutable activity history for status, scope, assignment, budget, and approval changes.
- Dashboard reporting for project health, on-time delivery, team utilization, billable hours, margins, milestone performance, SLA compliance, and revenue by service line.
- Link quotations to projects and approved changes; link time, expenses, purchase orders, invoices, and payments for true project profitability.

## 5. Delivery sequence

### Release A — Brand alignment

Official logo, favicon, palette, typography, product naming, broad service copy, and consistent signed-in navigation.

### Release B — Project core

Project types, project teams, phases, milestones, richer tasks, project overview, portfolio filters, and activity history.

### Release C — Planning and delivery

Board, timeline, dependencies, comments, files, approvals, change requests, reusable templates, and project notifications.

### Release D — Resource and commercial control

Time tracking, workload/capacity, project budgets, quotation-to-project handoff, invoice linkage, expenses, and profitability.

### Release E — IT service operations

Support tickets, SLA policies, recurring maintenance, asset/service links, deployments, incidents, and client-facing project/support views.

## Technical details

- Extend the existing `projects`, `tasks`, `approvals`, notifications, finance, and production structures rather than replacing working modules.
- Add normalized project phases, milestones, memberships, task dependencies, time entries, risks/issues, comments, attachments, change requests, activity events, service templates, and SLA records.
- Keep roles in the existing dedicated role system and enforce project access in the backend for every new record.
- Store flexible service details separately from universal project fields so each project type stays focused.
- Add project templates that instantiate standard phases, milestones, task groups, approval gates, and notification rules.
- Build each release end-to-end: database rules, working screens, notifications, and reporting together.

## Acceptance checks

- Tekrem’s official mark and brand palette appear consistently on public, auth, and signed-in screens.
- The product no longer presents Tekrem as only a design-and-print company.
- Existing print, inventory, procurement, finance, and notification workflows still work.
- A manager can create different project types without seeing irrelevant fields.
- A project can be tracked from quotation through delivery, approval, billing, and profitability.
- Team members can clearly see assigned work, priorities, blockers, and deadlines.
- Client access reveals only the client’s own projects, deliverables, approvals, invoices, and support requests.
