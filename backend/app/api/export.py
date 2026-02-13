from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse, JSONResponse
from io import BytesIO
import json
from openpyxl import Workbook
from openpyxl.worksheet.worksheet import Worksheet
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


@router.get("/prism-elements/{element_id}/export/json")
async def export_json(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        cluster = await client.get_cluster()
        vms = await client.get_vms()
        hosts = await client.get_hosts()
        containers = await client.get_storage_containers()
        volume_groups = await client.get_volume_groups()
        pools = await client.get_storage_pools()
        alerts = await client.get_alerts()
        
        data = {
            "cluster": cluster,
            "vms": vms,
            "hosts": hosts,
            "storage_containers": containers,
            "volume_groups": volume_groups,
            "storage_pools": pools,
            "alerts": alerts
        }
        
        return JSONResponse(
            content=data,
            headers={
                "Content-Disposition": f"attachment; filename=nutanix_export_{element_id}.json"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


@router.get("/prism-elements/{element_id}/export/excel")
async def export_excel(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        cluster = await client.get_cluster()
        vms = await client.get_vms()
        hosts = await client.get_hosts()
        containers = await client.get_storage_containers()
        volume_groups = await client.get_volume_groups()
        pools = await client.get_storage_pools()
        alerts = await client.get_alerts()
        
        wb = Workbook()
        
        ws_cluster: Worksheet = wb.active  # type: ignore[assignment]
        ws_cluster.title = "Cluster"
        ws_cluster.append(["Property", "Value"])
        for key, value in cluster.items():
            if not isinstance(value, (dict, list)):
                ws_cluster.append([key, str(value)])
        
        ws_vms = wb.create_sheet("VMs")
        ws_vms.append(["UUID", "Name", "Power State", "vCPUs", "Memory (MB)"])
        for vm in vms:
            ws_vms.append([
                vm.get("uuid", ""),
                vm.get("name", ""),
                vm.get("power_state", ""),
                vm.get("num_vcpus", 0),
                vm.get("memory_mb", 0)
            ])
        
        ws_hosts = wb.create_sheet("Hosts")
        ws_hosts.append(["UUID", "Name", "Serial", "Model", "VMs"])
        for host in hosts:
            ws_hosts.append([
                host.get("uuid", ""),
                host.get("name", ""),
                host.get("serial", ""),
                host.get("block_model_name", ""),
                host.get("num_vms", 0)
            ])
        
        ws_containers = wb.create_sheet("Storage Containers")
        ws_containers.append(["UUID", "Name", "Usage (Bytes)", "Capacity (Bytes)", "RF"])
        for c in containers:
            usage_stats = c.get("usage_stats", {})
            ws_containers.append([
                c.get("storage_container_uuid", ""),
                c.get("name", ""),
                usage_stats.get("storage.usage_bytes", 0),
                usage_stats.get("storage.capacity_bytes", 0),
                c.get("replication_factor", 2)
            ])
        
        ws_vgs = wb.create_sheet("Volume Groups")
        ws_vgs.append(["UUID", "Name", "Disk Count", "Total Size (Bytes)"])
        for vg in volume_groups:
            disk_list = vg.get("disk_list", [])
            ws_vgs.append([
                vg.get("uuid", ""),
                vg.get("name", ""),
                len(disk_list),
                sum(d.get("vmdisk_size_bytes", 0) for d in disk_list)
            ])
        
        ws_pools = wb.create_sheet("Storage Pools")
        ws_pools.append(["ID", "Name", "Usage (Bytes)", "Capacity (Bytes)"])
        for p in pools:
            usage_stats = p.get("usage_stats", {})
            ws_pools.append([
                p.get("id", ""),
                p.get("name", ""),
                usage_stats.get("storage.usage_bytes", 0),
                p.get("capacity", 0)
            ])
        
        ws_alerts = wb.create_sheet("Alerts")
        ws_alerts.append(["ID", "Title", "Severity", "Resolved", "Message"])
        for a in alerts:
            ws_alerts.append([
                a.get("id", ""),
                a.get("alert_title", ""),
                a.get("severity", ""),
                a.get("resolved", False),
                a.get("message", "")
            ])
        
        output = BytesIO()
        wb.save(output)
        output.seek(0)
        
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f"attachment; filename=nutanix_export_{element_id}.xlsx"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()
