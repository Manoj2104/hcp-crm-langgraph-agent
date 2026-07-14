import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Table, Boolean, Float
from sqlalchemy.orm import relationship
from backend.database.connection import Base

# Association table for Interaction <-> Product (Many-to-Many)
interaction_product_association = Table(
    'interaction_products',
    Base.metadata,
    Column('interaction_id', Integer, ForeignKey('interactions.id', ondelete='CASCADE'), primary_key=True),
    Column('product_id', Integer, ForeignKey('products.id', ondelete='CASCADE'), primary_key=True)
)

class User(Base):
    __tablename__ = 'users'
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="sales_rep")  # sales_rep, manager, admin
    full_name = Column(String(100), default="Robert Brown")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    # Relationships
    interactions = relationship("Interaction", back_populates="user")
    tasks = relationship("Task", back_populates="user")
    notifications = relationship("Notification", back_populates="user")
    audit_logs = relationship("AuditLog", back_populates="user")

class Hospital(Base):
    __tablename__ = 'hospitals'
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, index=True, nullable=False)
    address = Column(String(255), nullable=True)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    phone = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Relationships
    doctors = relationship("Doctor", back_populates="hospital")

class Doctor(Base):
    __tablename__ = 'doctors'
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), index=True, nullable=False)
    specialty = Column(String(100), index=True, nullable=False)
    hospital_id = Column(Integer, ForeignKey('hospitals.id', ondelete='SET NULL'), nullable=True)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    phone = Column(String(50), nullable=True)
    email = Column(String(100), nullable=True)
    products_interested = Column(String(255), nullable=True)  # Comma-separated list or JSON
    last_visit = Column(DateTime, nullable=True)
    next_follow_up = Column(DateTime, nullable=True)
    interaction_count = Column(Integer, default=0)
    ai_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    # Relationships
    hospital = relationship("Hospital", back_populates="doctors")
    interactions = relationship("Interaction", back_populates="doctor")
    tasks = relationship("Task", back_populates="doctor")

class Product(Base):
    __tablename__ = 'products'
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    therapeutic_area = Column(String(100), index=True, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Interaction(Base):
    __tablename__ = 'interactions'
    
    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey('doctors.id', ondelete='CASCADE'), nullable=False)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    interaction_date = Column(DateTime, default=datetime.datetime.utcnow)
    interaction_type = Column(String(50), nullable=False)  # in_person, virtual, phone, email
    duration_minutes = Column(Integer, default=15)
    objectives = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    competitor_mentioned = Column(String(255), nullable=True)
    objections = Column(Text, nullable=True)
    next_follow_up_date = Column(DateTime, nullable=True)
    next_action_notes = Column(Text, nullable=True)
    quality_score = Column(Float, default=0.0)
    sentiment = Column(String(50), nullable=True)  # positive, neutral, negative
    summary = Column(Text, nullable=True)
    is_draft = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Relationships
    doctor = relationship("Doctor", back_populates="interactions")
    user = relationship("User", back_populates="interactions")
    products = relationship("Product", secondary=interaction_product_association)

class Task(Base):
    __tablename__ = 'tasks'
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    doctor_id = Column(Integer, ForeignKey('doctors.id', ondelete='CASCADE'), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    due_date = Column(DateTime, nullable=False)
    priority = Column(String(50), default="medium")  # low, medium, high
    status = Column(String(50), default="pending")  # pending, completed
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="tasks")
    doctor = relationship("Doctor", back_populates="tasks")

class Notification(Base):
    __tablename__ = 'notifications'
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="notifications")

class AuditLog(Base):
    __tablename__ = 'audit_logs'
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    action = Column(String(100), nullable=False)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="audit_logs")
