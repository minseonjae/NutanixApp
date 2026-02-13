import json
import os
from typing import List, Optional
from datetime import datetime
from app.core.config import settings
from app.schemas.prism_element import PrismElement, PrismElementCreate, PrismElementUpdate
from app.services.nutanix_client import NutanixClient


class PrismElementStore:
    def __init__(self):
        self.file_path = os.path.join(settings.DATA_DIR, settings.PRISM_ELEMENTS_FILE)
        self._ensure_file_exists()
    
    def _ensure_file_exists(self):
        if not os.path.exists(self.file_path):
            with open(self.file_path, "w") as f:
                json.dump([], f)
    
    def _load(self) -> List[dict]:
        with open(self.file_path, "r") as f:
            return json.load(f)
    
    def _save(self, data: List[dict]):
        with open(self.file_path, "w") as f:
            json.dump(data, f, indent=2, default=str)
    
    def get_all(self) -> List[PrismElement]:
        data = self._load()
        return [PrismElement(**item) for item in data]
    
    def get_by_id(self, element_id: str) -> Optional[PrismElement]:
        data = self._load()
        for item in data:
            if item.get("id") == element_id:
                return PrismElement(**item)
        return None
    
    async def create(self, element: PrismElementCreate) -> PrismElement:
        client = NutanixClient(
            address=element.address,
            port=element.port,
            username=element.username,
            password=element.password
        )
        
        try:
            cluster_info = await client.test_connection()
            cluster_name = cluster_info.get("name", "Unknown Cluster")
        except Exception as e:
            raise ValueError(f"Failed to connect to Prism Element: {str(e)}")
        finally:
            await client.close()
        
        new_element = PrismElement(
            **element.model_dump(),
            cluster_name=cluster_name
        )
        
        data = self._load()
        data.append(new_element.model_dump())
        self._save(data)
        
        return new_element
    
    def update(self, element_id: str, update_data: PrismElementUpdate) -> Optional[PrismElement]:
        data = self._load()
        for i, item in enumerate(data):
            if item.get("id") == element_id:
                update_dict = update_data.model_dump(exclude_unset=True)
                update_dict["updated_at"] = datetime.now().isoformat()
                data[i].update(update_dict)
                self._save(data)
                return PrismElement(**data[i])
        return None
    
    def delete(self, element_id: str) -> bool:
        data = self._load()
        new_data = [item for item in data if item.get("id") != element_id]
        if len(new_data) < len(data):
            self._save(new_data)
            return True
        return False


prism_store = PrismElementStore()
