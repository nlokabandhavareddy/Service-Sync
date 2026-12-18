import sys
from sqlalchemy.orm import class_mapper
import app.models as models

def generate_mermaid_erd():
    metadata = models.Base.metadata
    
    tables = metadata.tables
    
    mermaid_out = []
    mermaid_out.append("```mermaid")
    mermaid_out.append("erDiagram")
    
    for name, obj in models.__dict__.items():
        if isinstance(obj, type) and issubclass(obj, models.Base) and obj != models.Base:
            mapper = class_mapper(obj)
            table_name = mapper.local_table.name
            
            mermaid_out.append(f"    {table_name.upper()} {{")
            
            for column in mapper.columns:
                type_name = str(column.type).split('(')[0]
                pk_fk = ""
                if column.primary_key:
                    pk_fk = " PK"
                elif column.foreign_keys:
                    pk_fk = " FK"
                mermaid_out.append(f"        {type_name} {column.name}{pk_fk}")
            
            mermaid_out.append("    }")
            
    for table_name, table in tables.items():
        for fk in table.foreign_keys:
            target_table = fk.column.table.name
            mermaid_out.append(f"    {target_table.upper()} ||--o{{ {table_name.upper()} : has")

    mermaid_out.append("```")
    return "\n".join(mermaid_out)

if __name__ == "__main__":
    mermaid_erd = generate_mermaid_erd()
    
    with open("database_erd.md", "w") as f:
        f.write("# ServiceSync Physical Database Schema (ERD)\n\n")
        f.write("This diagram is auto-generated directly from the SQLAlchemy models.\n\n")
        f.write(mermaid_erd)
        
    print("ERD generated successfully in database_erd.md")
