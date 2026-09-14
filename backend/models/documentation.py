from sqlalchemy import Column, Integer, String, Text
from database import Base

class Documentation(Base):
    __tablename__ = "documentation"

    id = Column(Integer, primary_key=True, index=True)
    titre = Column(String(200), nullable=False)          # ex: "Foration"
    description = Column(Text, nullable=False)
    machines_utilisees = Column(String(500), nullable=True)
    image_url = Column(String(500), nullable=True)
    recommandations = Column(Text, nullable=True)