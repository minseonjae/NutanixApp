from fastapi import APIRouter, HTTPException
from typing import List, Dict
import re
from app.schemas.nutanix import Alert, AlertSummary
from app.services.prism_store import prism_store
from app.services.nutanix_client import NutanixClient

router = APIRouter()


def _normalize_severity(raw: str) -> str:
    """Convert Nutanix severity (kCritical, kWarning, kInfo) to lowercase without 'k' prefix."""
    if raw and raw.startswith("k"):
        return raw[1:].lower()
    return raw.lower() if raw else ""


def _resolve_alert_template(template: str, alert_data: dict) -> str:
    """Resolve template variables like {nic_name} in alert title/message using context data."""
    if not template:
        return template or ""
    
    # Build parameter map from context_types and context_values
    params: Dict[str, str] = {}
    
    context_types = alert_data.get("context_types", [])
    context_values = alert_data.get("context_values", [])
    for ct, cv in zip(context_types, context_values):
        params[ct] = cv
    
    # Also check default_key_values (some alerts use this)
    default_kvs = alert_data.get("default_key_values", {})
    if isinstance(default_kvs, dict):
        params.update(default_kvs)
    
    # Also merge in any parameters from 'parameters' field
    alert_params = alert_data.get("parameters", {})
    if isinstance(alert_params, dict):
        params.update(alert_params)
    
    # Use a safe replacement: replace {key} if key exists in params, leave as-is otherwise
    def replace_match(match):
        key = match.group(1)
        return params.get(key, match.group(0))
    
    resolved = re.sub(r'\{(\w+)\}', replace_match, template)
    return resolved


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


@router.get("/prism-elements/{element_id}/alerts/summary", response_model=AlertSummary)
async def get_alert_summary(element_id: str):
    client = get_nutanix_client(element_id)
    try:
        alerts = await client.get_alerts(resolved=False)
        
        critical = sum(1 for a in alerts if _normalize_severity(a.get("severity", "")) == "critical")
        warning = sum(1 for a in alerts if _normalize_severity(a.get("severity", "")) == "warning")
        info = sum(1 for a in alerts if _normalize_severity(a.get("severity", "")) == "info")
        
        return AlertSummary(
            total=len(alerts),
            critical=critical,
            warning=warning,
            info=info
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


@router.get("/prism-elements/{element_id}/alerts", response_model=List[Alert])
async def list_alerts(element_id: str, resolved: bool = False):
    client = get_nutanix_client(element_id)
    try:
        alerts = await client.get_alerts(resolved=resolved)
        return [
            Alert(
                uuid=a.get("id", ""),
                alert_title=_resolve_alert_template(a.get("alert_title", ""), a),
                severity=_normalize_severity(a.get("severity", "")),
                created_time_stamp_in_usecs=a.get("created_time_stamp_in_usecs", 0),
                resolved=a.get("resolved", False),
                message=_resolve_alert_template(a.get("message"), a) if a.get("message") else None
            )
            for a in alerts
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()


@router.post("/prism-elements/{element_id}/alerts/{alert_uuid}/resolve")
async def resolve_alert(element_id: str, alert_uuid: str):
    client = get_nutanix_client(element_id)
    try:
        await client.resolve_alert(alert_uuid)
        return {"message": "Alert resolved successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await client.close()
