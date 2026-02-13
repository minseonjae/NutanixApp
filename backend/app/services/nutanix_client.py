import httpx
import base64
import ssl
from typing import Any, Dict, Optional


class NutanixClient:
    def __init__(self, address: str, port: int, username: str, password: str):
        self.base_url = f"https://{address}:{port}/api/nutanix/v2.0"
        self.auth_header = self._create_auth_header(username, password)
        self._client: Optional[httpx.AsyncClient] = None
    
    def _create_auth_header(self, username: str, password: str) -> str:
        credentials = f"{username}:{password}"
        encoded = base64.b64encode(credentials.encode()).decode()
        return f"Basic {encoded}"
    
    async def _get_client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                verify=False,
                timeout=30.0,
                headers={
                    "Authorization": self.auth_header,
                    "Content-Type": "application/json"
                }
            )
        return self._client
    
    async def close(self):
        if self._client and not self._client.is_closed:
            await self._client.aclose()
    
    async def _request(self, method: str, endpoint: str, **kwargs) -> Dict[str, Any]:
        client = await self._get_client()
        url = f"{self.base_url}{endpoint}"
        response = await client.request(method, url, **kwargs)
        response.raise_for_status()
        return response.json()
    
    async def get(self, endpoint: str, params: Optional[Dict] = None) -> Dict[str, Any]:
        return await self._request("GET", endpoint, params=params)
    
    async def post(self, endpoint: str, data: Optional[Dict] = None) -> Dict[str, Any]:
        return await self._request("POST", endpoint, json=data)
    
    async def get_cluster(self) -> Dict[str, Any]:
        result = await self.get("/clusters")
        entities = result.get("entities", [])
        return entities[0] if entities else {}
    
    async def get_cluster_stats(self) -> Dict[str, Any]:
        result = await self.get("/clusters")
        entities = result.get("entities", [])
        if entities:
            return entities[0].get("stats", {})
        return {}
    
    async def get_vms(self) -> list:
        try:
            result = await self.get("/vms", params={"include_vm_disk_config": "true", "include_vm_nic_config": "true"})
            return result.get("entities", [])
        except Exception:
            return []
    
    async def get_vm(self, vm_uuid: str) -> Dict[str, Any]:
        return await self.get(f"/vms/{vm_uuid}", params={"include_vm_disk_config": "true", "include_vm_nic_config": "true"})
    
    async def get_hosts(self) -> list:
        try:
            result = await self.get("/hosts")
            return result.get("entities", [])
        except Exception:
            return []
    
    async def get_host(self, host_uuid: str) -> Dict[str, Any]:
        return await self.get(f"/hosts/{host_uuid}")
    
    async def get_storage_containers(self) -> list:
        try:
            result = await self.get("/storage_containers")
            return result.get("entities", [])
        except Exception:
            return []
    
    async def get_volume_groups(self) -> list:
        try:
            result = await self.get("/volume_groups")
            return result.get("entities", [])
        except Exception:
            # volume_groups API may not be available in some Nutanix versions
            return []
    
    async def get_storage_pools(self) -> list:
        try:
            result = await self.get("/storage_pools")
            return result.get("entities", [])
        except Exception:
            return []
    
    async def get_alerts(self, resolved: bool = False) -> list:
        try:
            params = {"resolved": str(resolved).lower()}
            result = await self.get("/alerts", params=params)
            return result.get("entities", [])
        except Exception:
            return []
    
    async def resolve_alert(self, alert_uuid: str) -> Dict[str, Any]:
        return await self.post(f"/alerts/{alert_uuid}/resolve")
    
    async def test_connection(self) -> Dict[str, Any]:
        return await self.get_cluster()
