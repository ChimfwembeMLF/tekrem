# Creative Flow

If you're building this as Tekrem Creative's internal production system, don't build just a website. Build an ERP for a creative and print company. The website is simply the front door. The real value is in managing jobs, clients, production, inventory, billing, and approvals from one place.

Here's a comprehensive prompt for an AI coding model.

Full System Prompt

Act as a senior Software Architect and Full Stack Engineer.

Build a complete enterprise-grade Creative Agency & Print Management System called

TEKREM CREATIVE ERP

Technology Stack

Backend
- NestJS
- TypeScript
- PostgreSQL
- Prisma ORM
- Redis
- BullMQ
- JWT Authentication
- Refresh Tokens
- RBAC
- Swagger
- Socket.IO
- Docker
- MinIO (File Storage)
- PDF Generation
- Excel Export

Frontend

- React
- TypeScript
- Vite
- TailwindCSS
- Shadcn UI
- React Query
- React Hook Form
- Zod
- Framer Motion
- Anime.js
- React Router
- TanStack Table
- Recharts

Architecture

Follow Clean Architecture.

Modules

- Authentication
- Users
- Roles
- Permissions
- Clients
- CRM
- Quotations
- Orders
- Production
- Printing
- Branding
- Design
- Inventory
- Procurement
- Suppliers
- Machines
- Projects
- Tasks
- Finance
- HR
- Notifications
- Reports
- Dashboard
- File Manager
- Settings
- Audit Logs

--------------------------------------------------

Authentication

Login

Forgot Password

Reset Password

Two Factor Authentication

Email Verification

Refresh Tokens

Session Management

Permission Based Access

Role Based Access

--------------------------------------------------

User Roles

Super Admin

Managing Director

Creative Director

Production Manager

Graphic Designer

Brand Specialist

Sales Executive

Marketing Officer

Receptionist

Finance Officer

Inventory Officer

Machine Operator

Print Operator

Driver

Customer

--------------------------------------------------

Dashboard

Animated KPIs

Today's Jobs

Pending Quotes

Active Projects

Revenue

Monthly Sales

Production Queue

Machine Status

Inventory Alerts

Customer Growth

Recent Activities

Charts

Live Notifications

--------------------------------------------------

CRM

Manage Clients

Companies

Contacts

Leads

Sales Pipeline

Follow Ups

Notes

Meetings

Email History

Documents

Client Timeline

--------------------------------------------------

Quotation System

Create quotation

Multiple products

Discounts

VAT

Attachments

Approval Workflow

Convert quotation into project

PDF Generation

Email quotation

Revision History

--------------------------------------------------

Project Management

Projects

Milestones

Tasks

Kanban Board

Calendar

Deadlines

Comments

Mentions

Activity Timeline

Checklists

Attachments

--------------------------------------------------

Design Department

Design Requests

Artwork Approval

Version Control

Proof Approval

Mockups

Logo Files

Brand Guides

Color Profiles

Fonts

Illustrations

Preview Gallery

--------------------------------------------------

Production Module

Every project moves through

Received

↓

Design

↓

Client Approval

↓

Production

↓

Quality Control

↓

Packaging

↓

Dispatch

↓

Completed

Every stage updates automatically.

--------------------------------------------------

Printing Module

Manage

Banner Printing

Poster Printing

Business Cards

Flyers

Brochures

Books

Billboards

Signage

Vehicle Branding

Window Graphics

Roll-up Banners

Canvas Printing

Photo Printing

T-Shirt Printing

Mug Printing

Corporate Gifts

Laser Engraving

3D Printing

Each job records

Material

Dimensions

Quantity

Machine

Operator

Estimated Time

Actual Time

Waste

Cost

Status

--------------------------------------------------

Branding Module

Corporate Identity

Logo

Business Cards

Letterheads

Email Signature

Packaging

Brand Guidelines

Social Media Kit

Merchandise

--------------------------------------------------

Inventory

Materials

Vinyl

Ink

Paper

Canvas

Fabric

PVC

Acrylic

Wood

PLA

PETG

ABS

Toner

Frames

Packaging

Track

Stock

Purchases

Suppliers

Usage

Low Stock

Expiry

Barcode

QR Codes

--------------------------------------------------

Procurement

Purchase Orders

Goods Received

Supplier Payments

Supplier Rating

Invoice Upload

--------------------------------------------------

Machine Management

Large Format Printer

UV Printer

Laser Cutter

3D Printer

Heat Press

Vinyl Cutter

Laminator

Record

Maintenance

Downtime

Operator

Capacity

Health

--------------------------------------------------

Finance

Invoices

Payments

Expenses

Profit

Revenue

Taxes

Receipts

Refunds

Outstanding Payments

Reports

--------------------------------------------------

HR

Employees

Attendance

Leave

Payroll

Departments

Performance

--------------------------------------------------

Notifications

Email

SMS

WhatsApp

Push Notifications

Socket.IO

--------------------------------------------------

Reports

Sales Report

Production Report

Inventory Report

Profit Report

Customer Report

Employee Report

Machine Utilization

Material Consumption

Monthly Performance

--------------------------------------------------

Customer Portal

Customer Login

Track Projects

Approve Artwork

Download Invoices

Download Quotations

Upload Files

Chat

--------------------------------------------------

Admin Panel

Manage Everything

Users

Permissions

Roles

Settings

Templates

Taxes

Currencies

Countries

Branding

--------------------------------------------------

Animations

Use Anime.js

Animated Dashboard

Counters

Charts

Cards

Hover Effects

Transitions

Loading Screens

Page Transitions

Timeline Animations

Notifications

Success Animations

Progress Bars

--------------------------------------------------

UI

Modern SaaS Design

Dark Mode

Responsive

Beautiful Typography

Glassmorphism

Gradient Cards

Animated Sidebar

Collapsible Navigation

Premium Dashboard

--------------------------------------------------

Database

Design a normalized PostgreSQL database.

Include

ER Diagram

Indexes

Foreign Keys

Soft Deletes

Audit Fields

Transactions

--------------------------------------------------

API

REST API

Swagger Documentation

Validation

DTOs

Guards

Interceptors

Pagination

Filtering

Sorting

Searching

--------------------------------------------------

Security

JWT

RBAC

Helmet

Rate Limiting

Input Validation

Audit Logs

Encryption

Secure File Upload

--------------------------------------------------

Deployment

Docker

Docker Compose

NGINX

GitHub Actions

Dokploy

Environment Variables

Redis

MinIO

PostgreSQL

--------------------------------------------------

Testing

Unit Tests

Integration Tests

E2E Tests

--------------------------------------------------

Generate

Complete folder structure

Complete database schema

All Prisma models

All NestJS modules

All controllers

All services

All repositories

DTOs

React pages

React layouts

Components

Hooks

API services

Authentication

Permissions

Dashboard

Animations

Seeders

Docker files

GitHub Actions

README

API documentation

Production-ready code following enterprise best practices.


Suggested Module Breakdown

Instead of generating the entire system in one go, split it into phases:

PhaseModulesPhase 1Authentication, RBAC, Users, Dashboard, SettingsPhase 2CRM, Clients, Leads, QuotationsPhase 3Projects, Tasks, Design WorkflowPhase 4Production, Printing, Branding JobsPhase 5Inventory, Suppliers, ProcurementPhase 6Finance, Invoicing, PaymentsPhase 7HR, Notifications, ReportsPhase 8Customer Portal, Public WebsitePhase 9Analytics, AI Features, Workflow Automation

This phased approach is much more practical. Asking an AI to generate an entire ERP in one pass usually results in inconsistent architecture, duplicated code, and features that don't integrate well. Building it module by module lets you maintain a coherent codebase and review the design at each stage, which is exactly how production systems survive contact with reality.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fd4f48f6-d995-46f4-8bc5-274a6545a061).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
