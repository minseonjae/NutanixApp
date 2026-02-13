from fastapi import APIRouter, HTTPException
from typing import List
from app.schemas.nutanix import HostSummary, HostDetail, HostHardware
from app.services.prism_store import prism_store
from app.services.nutanix_client import NutanixClient

router = APIRouter()


def get_nutanix_client(element_id: str) -> NutanixClient:
    element = prism_store.get_by_id(element_id)
    if not element:
        raise HTTPException(status_code=404, detail="Prism Element not found")
    return NutanixClient(
        address=element.address,
        port=element.port,
        username=element.username,
        password=element.password
    )


@router.get("/prism-elements/{element_id}/hosts", response_model=List[HostSummary])
async def list_hosts(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        hosts = await client.get_hosts()
        return [
            HostSummary(
                uuid=host.get("uuid", ""),
                name=host.get("name", ""),
                serial=host.get("serial"),
                block_model=host.get("block_model_name"),
                block_serial=host.get("block_serial"),
                num_vms=host.get("num_vms", 0),
                num_cpu_cores=host.get("num_cpu_cores", 0),
                num_cpu_sockets=host.get("num_cpu_sockets", 0),
                cpu_model=host.get("cpu_model"),
                memory_capacity_in_bytes=host.get("memory_capacity_in_bytes", 0),
                hypervisor_full_name=host.get("hypervisor_full_name"),
                host_ip=host.get("hypervisor_address"),
                cvm_ip=host.get("controller_vm_backplane_ip") or host.get("service_vmexternal_ip"),
                ipmi_ip=host.get("ipmi_address")
            )
            for host in hosts
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


@router.get("/prism-elements/{element_id}/hosts/{host_uuid}", response_model=HostDetail)
async def get_host_detail(element_id: str, host_uuid: str):
    client = get_nutanix_client(element_id)
    try:
        host = await client.get_host(host_uuid)
        
        hardware = HostHardware(
            cpu_model=host.get("cpu_model"),
            num_cpu_cores=host.get("num_cpu_cores", 0),
            num_cpu_sockets=host.get("num_cpu_sockets", 0),
            memory_capacity_bytes=host.get("memory_capacity_in_bytes", 0)
        )
        
        disk_count = len(host.get("disk_hardware_configs", {}).keys()) if host.get("disk_hardware_configs") else 0
        
        # Try multiple keys for storage capacity
        usage_stats = host.get("usage_stats", {})
        storage_capacity = (
            usage_stats.get("storage.capacity_bytes")
            or usage_stats.get("storage_capacity_bytes")
            or 0
        )
        
        return HostDetail(
            uuid=host.get("uuid", ""),
            name=host.get("name", ""),
            serial=host.get("serial"),
            block_model=host.get("block_model_name"),
            block_serial=host.get("block_serial"),
            num_vms=host.get("num_vms", 0),
            num_cpu_cores=host.get("num_cpu_cores", 0),
            num_cpu_sockets=host.get("num_cpu_sockets", 0),
            cpu_model=host.get("cpu_model"),
            memory_capacity_in_bytes=host.get("memory_capacity_in_bytes", 0),
            hypervisor_full_name=host.get("hypervisor_full_name"),
            host_ip=host.get("hypervisor_address"),
            cvm_ip=host.get("controller_vm_backplane_ip") or host.get("service_vmexternal_ip"),
            ipmi_ip=host.get("ipmi_address"),
            hardware=hardware,
            disk_count=disk_count,
            storage_capacity_bytes=int(storage_capacity) if storage_capacity else 0
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()
