-- Enforce the advertised per-object upload size at the storage layer.
update storage.buckets
set file_size_limit = 26214400,
	allowed_mime_types = array['image/jpeg','image/png','image/webp']
where id = 'dorm-photos';
