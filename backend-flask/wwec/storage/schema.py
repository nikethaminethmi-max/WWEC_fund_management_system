"""Table definitions. Sheet tab names and column headers are identical to the Spring Boot version,
so an existing WWEC_fund_database Google Sheet keeps working without any changes."""
from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, InvalidOperation


@dataclass(frozen=True)
class Field:
    name: str
    header: str
    kind: str = "str"  # str | int | bool


@dataclass(frozen=True)
class Table:
    name: str
    tab: str
    key: str
    fields: tuple

    @property
    def headers(self) -> list[str]:
        return [f.header for f in self.fields]

    @property
    def key_kind(self) -> str:
        return next(f.kind for f in self.fields if f.name == self.key)

    def coerce(self, rec: dict) -> dict:
        out = {}
        for f in self.fields:
            out[f.name] = coerce_value(rec.get(f.name), f.kind)
        return out


def coerce_value(value, kind: str):
    if kind == "int":
        if value is None or value == "":
            return 0
        if isinstance(value, bool):
            return int(value)
        if isinstance(value, (int, float)):
            return int(value)
        try:
            return int(Decimal(str(value).replace(",", "").strip()))
        except (InvalidOperation, ValueError):
            return 0
    if kind == "bool":
        if isinstance(value, str):
            return value.strip().lower() in ("true", "1", "yes")
        return bool(value)
    # str
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


TABLES: dict[str, Table] = {
    "customers": Table("customers", "Customers", "id", (
        Field("id", "Customer ID"), Field("name", "Name"), Field("contact_number", "Contact Number"),
        Field("email", "Email"), Field("password_hash", "Password Hash"), Field("address", "Address"),
        Field("registration_date", "Registration Date"),
    )),
    "projects": Table("projects", "Projects", "id", (
        Field("id", "Project ID"), Field("customer_id", "Customer ID"), Field("name", "Name"),
        Field("location", "Location"), Field("description", "Description"), Field("start_date", "Start Date"),
        Field("expected_completion_date", "Expected Completion Date"), Field("created_at", "Created At"),
    )),
    "parts": Table("parts", "Parts", "id", (
        Field("id", "Part ID"), Field("project_id", "Project ID"), Field("part_order", "Part Order", "int"),
        Field("name", "Name"), Field("description", "Description"), Field("agreed_cost", "Agreed Cost", "int"),
        Field("paid_amount", "Paid Amount", "int"), Field("construction_status", "Construction Status"),
        Field("photos_json", "Photos"),
    )),
    "payments": Table("payments", "Payments", "id", (
        Field("id", "Payment ID"), Field("customer_id", "Customer ID"), Field("project_id", "Project ID"),
        Field("part_id", "Part ID"), Field("amount", "Amount", "int"), Field("method", "Method"),
        Field("date", "Date"), Field("reference", "Reference"), Field("confirmed_by", "Confirmed By"),
        Field("status", "Status"),
    )),
    "admins": Table("admins", "Admins", "username", (
        Field("username", "Username"), Field("password_hash", "Password Hash"),
        Field("staff_name", "Staff Name"), Field("staff_title", "Staff Title"),
    )),
    "reset_tokens": Table("reset_tokens", "ResetTokens", "id", (
        Field("id", "Token ID", "int"), Field("customer_id", "Customer ID"), Field("email", "Email"),
        Field("code_hash", "Code Hash"), Field("expires_at", "Expires At"), Field("used", "Used", "bool"),
        Field("failed_attempts", "Failed Attempts", "int"),
    )),
}