from pydantic import BaseModel
from typing import List

class VMExportRequest(BaseModel):
    columns: List[str]
    network_separator: str = ", "
    format: str = "excel"
