# routers/anatomy_sketchfab.py
"""
Backend endpoint for Sketchfab 3D model embeds in Clinical Correlations section.
"""
from fastapi import APIRouter
from typing import List, Dict, Any

router = APIRouter()


@router.get("/anatomy/sketchfab-models")
def get_sketchfab_models() -> List[Dict[str, Any]]:
    """
    Returns list of Sketchfab 3D model embeds for Clinical Correlations section.
    These are trusted Sketchfab embeds provided in the repository.
    """
    return [
        {
            "id": "heart",
            "name": "Realistic Human Heart",
            "title": "Realistic Human Heart",
            "author": "neshallads",
            "sketchfabUrl": "https://sketchfab.com/3d-models/realistic-human-heart-3f8072336ce94d18b3d0d055a1ece089?utm_medium=embed&utm_campaign=share-popup&utm_content=3f8072336ce94d18b3d0d055a1ece089",
            "embedSrc": "https://sketchfab.com/models/3f8072336ce94d18b3d0d055a1ece089/embed",
            "system": "Cardiovascular"
        },
        {
            "id": "nervous-system",
            "name": "NervousSystem100",
            "title": "NervousSystem100",
            "author": "DendiExpress",
            "sketchfabUrl": "https://sketchfab.com/3d-models/nervoussystem100-5984cba5e37b46139187d9eea58c1628?utm_medium=embed&utm_campaign=share-popup&utm_content=5984cba5e37b46139187d9eea58c1628",
            "embedSrc": "https://sketchfab.com/models/5984cba5e37b46139187d9eea58c1628/embed",
            "system": "Nervous"
        },
        {
            "id": "ear",
            "name": "Anatomi Telinga (Ear Anatomy)",
            "title": "Anatomi Telinga (Ear Anatomy)",
            "author": "Umar Faruq",
            "sketchfabUrl": "https://sketchfab.com/3d-models/anatomi-telinga-ear-anatomy-d171ebfefbb6453bb290f7c787c0f5db?utm_medium=embed&utm_campaign=share-popup&utm_content=d171ebfefbb6453bb290f7c787c0f5db",
            "embedSrc": "https://sketchfab.com/models/d171ebfefbb6453bb290f7c787c0f5db/embed",
            "system": "Sensory"
        },
        {
            "id": "lungs",
            "name": "Struktur Paru-Paru Manusia 3D Model",
            "title": "Struktur Paru-Paru Manusia 3D Model",
            "author": "Fadilah Putri P.",
            "sketchfabUrl": "https://sketchfab.com/3d-models/struktur-paru-paru-manusia-3d-model-648f6a92ebb54914846d59f9c424d2f8?utm_medium=embed&utm_campaign=share-popup&utm_content=648f6a92ebb54914846d59f9c424d2f8",
            "embedSrc": "https://sketchfab.com/models/648f6a92ebb54914846d59f9c424d2f8/embed",
            "system": "Respiratory"
        },
        {
            "id": "eye",
            "name": "Anatomical Eye ball",
            "title": "Anatomical Eye ball",
            "author": "assetfactory",
            "sketchfabUrl": "https://sketchfab.com/3d-models/anatomical-eye-ball-281784b8e6ff4713991cdee224f07b09?utm_medium=embed&utm_campaign=share-popup&utm_content=281784b8e6ff4713991cdee224f07b09",
            "embedSrc": "https://sketchfab.com/models/281784b8e6ff4713991cdee224f07b09/embed",
            "system": "Sensory"
        },
        {
            "id": "brain",
            "name": "Cerebellum",
            "title": "Cerebellum",
            "author": "arloopa",
            "sketchfabUrl": "https://sketchfab.com/3d-models/cerebellum-d0bbd40188c84e99a89f816615fbeeaf?utm_medium=embed&utm_campaign=share-popup&utm_content=d0bbd40188c84e99a89f816615fbeeaf",
            "embedSrc": "https://sketchfab.com/models/d0bbd40188c84e99a89f816615fbeeaf/embed",
            "system": "Nervous"
        },
        {
            "id": "skull",
            "name": "Skull",
            "title": "Skull",
            "author": "Arrangemonk",
            "sketchfabUrl": "https://sketchfab.com/3d-models/skull-c1c8630e0ae84fa19ede315677677997?utm_medium=embed&utm_campaign=share-popup&utm_content=c1c8630e0ae84fa19ede315677677997",
            "embedSrc": "https://sketchfab.com/models/c1c8630e0ae84fa19ede315677677997/embed",
            "system": "Musculoskeletal"
        }
    ]

