from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from io import BytesIO
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from typing import List
from app.schemas.nutanix import VMSummary, VMDetail, VMStats, VMNic, VMDisk
from app.schemas.export import VMExportRequest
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


@router.get("/prism-elements/{element_id}/vms/stats", response_model=VMStats)
async def get_vm_stats(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        vms = await client.get_vms()
        powered_on = sum(1 for vm in vms if vm.get("power_state") == "on")
        powered_off = len(vms) - powered_on
        return VMStats(
            total_vms=len(vms),
            powered_on=powered_on,
            powered_off=powered_off
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


@router.get("/prism-elements/{element_id}/vms", response_model=List[VMSummary])
async def list_vms(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        vms = await client.get_vms()
        return [
            VMSummary(
                uuid=vm.get("uuid", ""),
                name=vm.get("name", ""),
                power_state=vm.get("power_state", "unknown"),
                num_vcpus=vm.get("num_vcpus", 0),
                memory_mb=vm.get("memory_mb", 0)
            )
            for vm in vms
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


@router.get("/prism-elements/{element_id}/vms/{vm_uuid}", response_model=VMDetail)
async def get_vm_detail(element_id: str, vm_uuid: str):
    client = get_nutanix_client(element_id)
    try:
        vm = await client.get_vm(vm_uuid)
        
        nics = []
        for nic in vm.get("vm_nics", []):
            nics.append(VMNic(
                mac_address=nic.get("mac_address", ""),
                ip_addresses=nic.get("ip_addresses", []),
                network_uuid=nic.get("network_uuid"),
                vlan_id=nic.get("vlan_id")
            ))
        
        disks = []
        for disk in vm.get("vm_disk_info", []):
            # Try multiple possible field names for disk size
            disk_size = (
                disk.get("size") or 
                disk.get("disk_capacity_in_bytes") or 
                disk.get("vm_disk_size") or
                disk.get("capacity_bytes") or
                0
            )
            disks.append(VMDisk(
                disk_address=disk.get("disk_address"),
                size_bytes=disk_size,
                storage_container_uuid=disk.get("storage_container_uuid")
            ))
        
        hosts = await client.get_hosts()
        host_name = None
        host_uuid = vm.get("host_uuid")
        if host_uuid:
            for h in hosts:
                if h.get("uuid") == host_uuid:
                    host_name = h.get("name")
                    break
        
        return VMDetail(
            uuid=vm.get("uuid", ""),
            name=vm.get("name", ""),
            power_state=vm.get("power_state", "unknown"),
            num_vcpus=vm.get("num_vcpus", 0),
            memory_mb=vm.get("memory_mb", 0),
            host_uuid=host_uuid,
            host_name=host_name,
            disks=disks,
            nics=nics,
            volume_group_uuids=vm.get("volume_group_uuid_list", []),
            affinity_host_uuids=vm.get("affinity", {}).get("host_uuids", [])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


# Define available columns for ordering and categorization
AVAILABLE_COLUMNS = {
    "Basic": ["Name", "UUID", "Power State", "vCPUs", "Memory (MB)", "Description"],
    "Host": ["Host Name", "Host UUID"],
    "Storage": ["Disk Count", "Total Storage (GB)", "Storage Containers"],
    "Networking": ["IP Addresses", "MAC Addresses", "Network Names"]
}

@router.post("/prism-elements/{element_id}/vms/export")
async def export_vms_custom(element_id: str, request: VMExportRequest):
    client = get_nutanix_client(element_id)
    try:
        # Fetch all VMs and Hosts for mapping
        vms = await client.get_vms()
        hosts = await client.get_hosts()
        
        # Create Host UUID to Name map
        host_map = {h.get("uuid"): h.get("name", "Unknown") for h in hosts}
        
        wb = Workbook()
        ws = wb.active
        ws.title = "Virtual Machines"
        
        # Prepare Ordered Columns and Categories
        ordered_columns = []
        category_map = {} # col -> category
        
        # Sort request columns based on AVAILABLE_COLUMNS order
        for category, cols in AVAILABLE_COLUMNS.items():
            for col in cols:
                if col in request.columns:
                    ordered_columns.append(col)
                    category_map[col] = category
                    
        # Add any remaining columns that might not be in AVAILABLE_COLUMNS (fallback)
        for col in request.columns:
            if col not in ordered_columns:
                ordered_columns.append(col)
                category_map[col] = "Other"

        # JSON Export Logic
        if request.format == "json":
            json_results = []
            network_cols = set(AVAILABLE_COLUMNS["Networking"])
            
            for vm in vms:
                vm_data = {}
                vm_nics = vm.get("vm_nics", [])
                
                # 1. Process Non-Network Columns
                for col in ordered_columns:
                    if col in network_cols:
                        continue
                        
                    val = None
                    if col == "Name":
                        val = vm.get("name", "")
                    elif col == "Power State":
                        val = vm.get("power_state", "")
                    elif col == "vCPUs":
                        val = vm.get("num_vcpus", 0)
                    elif col == "Memory (MB)":
                        val = vm.get("memory_mb", 0)
                    elif col == "UUID":
                        val = vm.get("uuid", "")
                    elif col == "Host Name":
                        host_uuid = vm.get("host_uuid")
                        val = host_map.get(host_uuid, "-") if host_uuid else "-"
                    elif col == "Host UUID":
                        val = vm.get("host_uuid", "-")
                    elif col == "Disk Count":
                        val = len(vm.get("vm_disk_info", []))
                    elif col == "Total Storage (GB)":
                        total_size_bytes = sum([
                            d.get("size") or d.get("disk_capacity_in_bytes") or d.get("vm_disk_size") or d.get("capacity_bytes") or 0
                            for d in vm.get("vm_disk_info", [])
                        ])
                        val = round(total_size_bytes / (1024**3), 2)
                    elif col == "Storage Containers":
                        containers = set()
                        for disk in vm.get("vm_disk_info", []):
                            if disk.get("storage_container_uuid"):
                                containers.add(disk.get("storage_container_uuid"))
                        val = list(containers) # JSON serializable list
                    elif col == "Description":
                        val = vm.get("description", "")
                    
                    vm_data[col] = val

                # 2. Process Network Columns (Structured List)
                # Check if any network column is requested
                requested_network_cols = [c for c in ordered_columns if c in network_cols]
                
                if requested_network_cols:
                    networks = []
                    for nic in vm_nics:
                        nic_data = {}
                        for col in requested_network_cols:
                            if col == "IP Addresses":
                                nic_data[col] = nic.get("ip_addresses", [])
                            elif col == "MAC Addresses":
                                nic_data[col] = nic.get("mac_address", "")
                            elif col == "Network Names":
                                nic_data[col] = nic.get("network_uuid", "") # UUID for now
                        networks.append(nic_data)
                    
                    vm_data["Networks"] = networks

                json_results.append(vm_data)

            import json
            json_str = json.dumps(json_results, indent=2, default=str)
            return StreamingResponse(
                BytesIO(json_str.encode()),
                media_type="application/json",
                headers={
                    "Content-Disposition": f"attachment; filename=vms_export_{element_id}.json"
                }
            )

        # Excel Export Logic
        else:
            # 1. Add Category Header Row
            from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
            
            header_font = Font(bold=True)
            header_fill = PatternFill(start_color="E0E0E0", end_color="E0E0E0", fill_type="solid")
            center_alignment = Alignment(horizontal="center", vertical="center")
            thin_border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))

            # Group by category for merging
            category_groups = []
            current_cat = None
            current_group_start = 1
            
            for i, col in enumerate(ordered_columns):
                cat = category_map.get(col, "Other")
                if cat != current_cat:
                    if current_cat:
                        category_groups.append((current_cat, current_group_start, i))
                    current_cat = cat
                    current_group_start = i + 1
            if current_cat:
                category_groups.append((current_cat, current_group_start, len(ordered_columns)))
                
            for cat, start_col, end_col in category_groups:
                cell = ws.cell(row=1, column=start_col, value=cat)
                if end_col > start_col:
                    ws.merge_cells(start_row=1, start_column=start_col, end_row=1, end_column=end_col)
                cell.font = header_font
                cell.fill = header_fill
                cell.alignment = center_alignment
                cell.border = thin_border
                # Apply border to merged cells range
                for c in range(start_col, end_col + 1):
                    ws.cell(row=1, column=c).border = thin_border

            # 2. Add Column Header Row
            for i, col in enumerate(ordered_columns, 1):
                cell = ws.cell(row=2, column=i, value=col)
                cell.font = header_font
                cell.fill = header_fill
                cell.alignment = center_alignment
                cell.border = thin_border

            # Check if we should split rows per NIC
            use_split_rows = request.network_separator == "split"
            separator = ", " if use_split_rows else request.network_separator
            
            # Check if newline separator is used for wrapping text (only if not splitting)
            use_wrap_text = not use_split_rows and "\n" in request.network_separator
            
            current_row_idx = 3 # Start data from row 3

            for vm in vms:
                # Prepare list of items to iterate (e.g. NICs)
                iterations = []
                vm_nics = vm.get("vm_nics", [])
                
                if use_split_rows:
                    if not vm_nics:
                        iterations.append(None) # No NIC case
                    else:
                        iterations.extend(vm_nics)
                else:
                    iterations.append(vm_nics) # Pass all NICs as a list for aggregation
                    
                for item in iterations:
                    current_nic = item if use_split_rows else None
                    all_nics = item if not use_split_rows else [] # item is list of nics here
                    
                    for i, col in enumerate(ordered_columns, 1):
                        val = ""
                        if col == "Name":
                            val = vm.get("name", "")
                        elif col == "Power State":
                            val = vm.get("power_state", "")
                        elif col == "vCPUs":
                            val = vm.get("num_vcpus", 0)
                        elif col == "Memory (MB)":
                            val = vm.get("memory_mb", 0)
                        elif col == "UUID":
                            val = vm.get("uuid", "")
                        elif col == "Host Name":
                            host_uuid = vm.get("host_uuid")
                            val = host_map.get(host_uuid, "-") if host_uuid else "-"
                        elif col == "Host UUID":
                            val = vm.get("host_uuid", "-")
                        
                        # Network Columns
                        elif col == "IP Addresses":
                            if use_split_rows:
                                if current_nic:
                                    val = ", ".join(current_nic.get("ip_addresses", []))
                                else:
                                    val = "-"
                            else:
                                ips = []
                                for nic in all_nics: # type: ignore
                                    ips.extend(nic.get("ip_addresses", []))
                                val = separator.join(ips)
                                
                        elif col == "MAC Addresses":
                            if use_split_rows:
                                if current_nic:
                                    val = current_nic.get("mac_address", "")
                                else:
                                    val = "-"
                            else:
                                macs = [nic.get("mac_address", "") for nic in all_nics] # type: ignore
                                val = separator.join(filter(None, macs))
                                
                        elif col == "Network Names":
                            if use_split_rows:
                                if current_nic:
                                    val = current_nic.get("network_uuid", "") # Using UUID for now as planned
                                else:
                                    val = "-"
                            else:
                                nets = [nic.get("network_uuid", "") for nic in all_nics] # type: ignore
                                val = separator.join(filter(None, nets))
                                
                        elif col == "Disk Count":
                            val = len(vm.get("vm_disk_info", []))
                        elif col == "Total Storage (GB)":
                            total_size_bytes = 0
                            for disk in vm.get("vm_disk_info", []):
                                total_size_bytes += (
                                    disk.get("size") or 
                                    disk.get("disk_capacity_in_bytes") or 
                                    disk.get("vm_disk_size") or
                                    disk.get("capacity_bytes") or
                                    0
                                )
                            # Convert to GB
                            val = round(total_size_bytes / (1024**3), 2)
                        elif col == "Storage Containers":
                            containers = set()
                            for disk in vm.get("vm_disk_info", []):
                                if disk.get("storage_container_uuid"):
                                    containers.add(disk.get("storage_container_uuid"))
                            val = ", ".join(containers)
                        elif col == "Description":
                            val = vm.get("description", "")
                        
                        cell = ws.cell(row=current_row_idx, column=i, value=str(val))
                        if use_wrap_text and "\n" in str(val):
                            cell.alignment = Alignment(wrap_text=True)

                    current_row_idx += 1
            
            output = BytesIO()
            wb.save(output)
            output.seek(0)
            
            return StreamingResponse(
                output,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={
                    "Content-Disposition": f"attachment; filename=vms_export_{element_id}.xlsx"
                }
            )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


