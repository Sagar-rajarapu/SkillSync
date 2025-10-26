"""
Set up Supabase storage buckets for the ATS application.
Creates required buckets and configures their policies.
"""
import os
import sys
from supabase import create_client, Client

def setup_storage_buckets(supabase: Client):
    """
    Create and configure storage buckets in Supabase
    """
    # Required buckets with their descriptions
    buckets = {
        "resumes": "Storage for candidate resumes",
        "profile-pictures": "Storage for user profile pictures",
        "company-logos": "Storage for company logos",
        "documents": "Storage for miscellaneous documents"
    }
    
    print("\nSetting up Supabase storage buckets...")
    for bucket_name, description in buckets.items():
        try:
            print(f"\nCreating bucket '{bucket_name}'...")
            # Create the bucket (this might throw if it already exists)
            result = supabase.storage.create_bucket(
                bucket_name,
                options={
                    'public': True,  # Allow public access to files
                    'file_size_limit': 5242880,  # 5MB limit
                    'allowed_mime_types': [
                        'application/pdf',  # For resumes and documents
                        'image/jpeg',       # For profile pictures and logos
                        'image/png',        # For profile pictures and logos
                        'image/gif'         # For profile pictures and logos
                    ]
                }
            )
            print(f"✅ Created bucket '{bucket_name}' successfully")
        except Exception as e:
            if 'already exists' in str(e):
                print(f"ℹ️  Bucket '{bucket_name}' already exists")
            else:
                print(f"❌ Error creating bucket '{bucket_name}': {str(e)}")

def main():
    """Main entry point"""
    print("Supabase Storage Setup")
    print("=====================")
    
    # Try to load config from env_local.py
    try:
        sys.path.append('./app/core')
        from env_local import SUPABASE_CONFIG
        supabase_url = SUPABASE_CONFIG.get("url")
        supabase_key = SUPABASE_CONFIG.get("service_role_key")
        print("Using local Python configuration")
    except ImportError:
        # Fall back to environment variables
        supabase_url = os.environ.get("SUPABASE_URL")
        supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        if not supabase_url or not supabase_key:
            print("Error: Missing Supabase configuration.")
            print("Please set up your environment variables or create app/core/env_local.py file.")
            sys.exit(1)
    
    try:
        # Create Supabase client
        print(f"\nConnecting to Supabase at {supabase_url}...")
        supabase = create_client(supabase_url, supabase_key)
        
        # Set up storage buckets
        setup_storage_buckets(supabase)
        
        print("\n✅ Storage setup completed successfully!")
        
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    main()
