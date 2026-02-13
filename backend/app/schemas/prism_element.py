from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
import uuid


class PrismElementBase(BaseModel):
    address: str
    port: int = 9440
    username: str
    password: str


class PrismElementCreate(PrismElementBase):
    pass


class PrismElementUpdate(BaseModel):
    address: Optional[str] = None
    port: Optional[int] = None
    username: Optional[str] = None
    password: Optional[str] = None


class PrismElement(PrismElementBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    cluster_name: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)


class PrismElementResponse(BaseModel):
    id: str
    address: str
    port: int
    username: str
    cluster_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime
