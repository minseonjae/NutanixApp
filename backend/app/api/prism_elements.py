from fastapi import APIRouter, HTTPException
from typing import List
from app.schemas.prism_element import (
    PrismElementCreate,
    PrismElementUpdate,
    PrismElementResponse,
    PrismElement
)
from app.services.prism_store import prism_store

router = APIRouter()


@router.get("/prism-elements", response_model=List[PrismElementResponse])
async def list_prism_elements():
    elements = prism_store.get_all()
    return [PrismElementResponse(
        id=e.id,
        address=e.address,
        port=e.port,
        username=e.username,
        cluster_name=e.cluster_name,
        created_at=e.created_at,
        updated_at=e.updated_at
    ) for e in elements]


@router.get("/prism-elements/{element_id}", response_model=PrismElementResponse)
async def get_prism_element(element_id: str):
    element = prism_store.get_by_id(element_id)
    if not element:
        raise HTTPException(status_code=404, detail="Prism Element not found")
    return PrismElementResponse(
        id=element.id,
        address=element.address,
        port=element.port,
        username=element.username,
        cluster_name=element.cluster_name,
        created_at=element.created_at,
        updated_at=element.updated_at
    )


@router.post("/prism-elements", response_model=PrismElementResponse)
async def create_prism_element(element: PrismElementCreate):
    try:
        new_element = await prism_store.create(element)
        return PrismElementResponse(
            id=new_element.id,
            address=new_element.address,
            port=new_element.port,
            username=new_element.username,
            cluster_name=new_element.cluster_name,
            created_at=new_element.created_at,
            updated_at=new_element.updated_at
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/prism-elements/{element_id}", response_model=PrismElementResponse)
async def update_prism_element(element_id: str, update_data: PrismElementUpdate):
    element = prism_store.update(element_id, update_data)
    if not element:
        raise HTTPException(status_code=404, detail="Prism Element not found")
    return PrismElementResponse(
        id=element.id,
        address=element.address,
        port=element.port,
        username=element.username,
        cluster_name=element.cluster_name,
        created_at=element.created_at,
        updated_at=element.updated_at
    )


@router.delete("/prism-elements/{element_id}")
async def delete_prism_element(element_id: str):
    if not prism_store.delete(element_id):
        raise HTTPException(status_code=404, detail="Prism Element not found")
    return {"message": "Prism Element deleted successfully"}
