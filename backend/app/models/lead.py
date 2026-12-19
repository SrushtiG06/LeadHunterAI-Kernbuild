from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

LeadStatus = Literal["New", "Contacted", "In Talks", "Won", "Lost"]


class CamelModel(BaseModel):
    """Python snake_case fields, camelCase JSON, so responses match the frontend `Lead` type."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class LeadCreate(CamelModel):
    company_name: str = Field(min_length=1)
    website: str
    industry: str
    location: str
    size: str
    summary: str = ""
    founder_name: str = ""
    founder_role: str = ""
    contact_email: str = ""
    opportunities: list[str] = Field(default_factory=list)
    score: int = Field(default=0, ge=0, le=100)
    status: LeadStatus = "New"


class Lead(LeadCreate):
    id: str
    created_at: str


class BulkLeadDeleteRequest(CamelModel):
    lead_ids: list[str] = Field(min_length=1, max_length=500)


class BulkLeadDeleteResult(CamelModel):
    deleted: int


class StatusUpdate(CamelModel):
    status: LeadStatus


class ResearchRequest(CamelModel):
    website: str = Field(min_length=3)


class ResearchResult(CamelModel):
    company_name: str = ""
    website: str
    industry: str = ""
    location: str = ""
    summary: str = ""
    founder_name: str = ""
    founder_role: str = ""
    contact_email: str = ""
    opportunities: list[str] = Field(default_factory=list)
    source: Literal["ai", "heuristic"]


class GeneratedEmail(CamelModel):
    subject: str
    body: str


class ScorePart(CamelModel):
    key: str
    label: str
    points: int
    max: int


class ScoreBreakdown(CamelModel):
    score: int
    parts: list[ScorePart]


class Email(CamelModel):
    id: str
    lead_id: str
    company_name: str = ""
    subject: str
    body: str
    sent: bool = False
    created_at: str


class EmailUpdate(CamelModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True, extra="forbid")
    subject: Optional[str] = Field(default=None, max_length=300)
    body: Optional[str] = None


class DiscoverRequest(CamelModel):
    industry: str = Field(min_length=2, max_length=80)
    location: str = Field(min_length=2, max_length=80)
    limit: int = Field(default=5, ge=1, le=10)