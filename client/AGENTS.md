<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- HR and time routes share a process workspace and pure tested capacity rules, so both screens use the same operating workflow.
- HR writes use the authenticated database hr_action function with transactional transitions and table guards; direct edits cannot bypass approvals or locked weeks.
- Payroll stores immutable monthly salary snapshots after approval; statutory deductions are manually reviewed rather than inferred from unconfigured tax rules.
- Shared record lists open add/edit as full pages via ?form=<table>&id=<id|new> and archive (archived_at) instead of deleting; child line items still hard-delete.
