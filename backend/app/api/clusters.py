from fastapi import APIRouter, HTTPException, Depends
from app.schemas.nutanix import ClusterInfo, ClusterStats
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


@router.get("/prism-elements/{element_id}/cluster", response_model=ClusterInfo)
async def get_cluster_info(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        cluster_data = await client.get_cluster()
        return ClusterInfo(
            uuid=cluster_data.get("uuid", ""),
            name=cluster_data.get("name", ""),
            cluster_external_ipaddress=cluster_data.get("cluster_external_ipaddress"),
            cluster_external_data_services_ipaddress=cluster_data.get("cluster_external_data_services_ipaddress"),
            timezone=cluster_data.get("timezone"),
            version=cluster_data.get("version"),
            num_nodes=cluster_data.get("num_nodes", 0)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


@router.get("/prism-elements/{element_id}/cluster/stats", response_model=ClusterStats)
async def get_cluster_stats(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        stats = await client.get_cluster_stats()
        return ClusterStats(
            controller_avg_io_latency_usecs=stats.get("controller_avg_io_latency_usecs"),
            controller_avg_read_io_latency_usecs=stats.get("controller_avg_read_io_latency_usecs"),
            controller_avg_write_io_latency_usecs=stats.get("controller_avg_write_io_latency_usecs"),
            controller_num_iops=stats.get("controller_num_iops"),
            controller_io_bandwidth_kBps=stats.get("controller_io_bandwidth_kBps"),
            controller_num_read_iops=stats.get("controller_num_read_iops"),
            controller_num_write_iops=stats.get("controller_num_write_iops")
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()
