from sqlalchemy import Column, Integer, String
from database import Base

class Documentation(Base):
    __tablename__ = "documentation"

    id = Column(Integer, primary_key=True, index=True)
    titre = Column(String, nullable=False)          # ex: "Foration"
    description = Column(String, nullable=False)
    machines_utilisees = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    recommandations = Column(String, nullable=True)