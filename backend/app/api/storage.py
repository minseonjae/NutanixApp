from fastapi import APIRouter, HTTPException
from typing import List
import logging
from app.schemas.nutanix import StorageContainer, VolumeGroup, StorageStats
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


@router.get("/prism-elements/{element_id}/storage/stats", response_model=StorageStats)
async def get_storage_stats(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        containers = await client.get_storage_containers()
        volume_groups = await client.get_volume_groups()
        
        return StorageStats(
            container_count=len(containers),
            volume_group_count=len(volume_groups)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


@router.get("/prism-elements/{element_id}/storage/containers", response_model=List[StorageContainer])
async def list_storage_containers(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        containers = await client.get_storage_containers()
        return [
            StorageContainer(
                uuid=c.get("storage_container_uuid", ""),
                name=c.get("name", ""),
                usage_bytes=int(c.get("usage_stats", {}).get("storage.usage_bytes", 0) or 0),
                capacity_bytes=int(c.get("usage_stats", {}).get("storage.capacity_bytes", 0) or 0),
                max_capacity_bytes=c.get("max_capacity", 0) or 0,
                replication_factor=c.get("replication_factor", 2),
                compression_enabled=c.get("compression_enabled", False),
                compression_delay_in_secs=c.get("compression_delay_in_secs"),
                finger_print_on_write=c.get("finger_print_on_write"),
                on_disk_dedup=c.get("on_disk_dedup"),
                erasure_code=c.get("erasure_code"),
                nfs_whitelist=c.get("nfs_whitelist", []),
                nfs_whitelist_inherited=c.get("nfs_whitelist_inherited", True)
            )
            for c in containers
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


@router.get("/prism-elements/{element_id}/storage/volume-groups", response_model=List[VolumeGroup])
async def list_volume_groups(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        vgs = await client.get_volume_groups()
        return [
            VolumeGroup(
                uuid=vg.get("uuid", ""),
                name=vg.get("name", ""),
                disk_count=len(vg.get("disk_list", [])),
                total_size_bytes=sum(d.get("vmdisk_size_bytes", 0) for d in vg.get("disk_list", [])),
                attachment_list=[a.get("vm_uuid", "") for a in vg.get("attachment_list", [])],
                iscsi_target=vg.get("iscsi_target"),
                enabled_authentications=vg.get("enabled_authentications"),
                flash_mode_enabled=vg.get("flash_mode_enabled", False),
                description=vg.get("description")
            )
            for vg in vgs
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()
