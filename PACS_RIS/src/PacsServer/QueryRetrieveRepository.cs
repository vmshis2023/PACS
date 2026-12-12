using FellowOakDicom;
using FellowOakDicom.Network;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Options;

namespace PacsServer;

/// <summary>Truy vấn/lấy ảnh theo DICOM Query/Retrieve (Study Root): C-FIND và C-MOVE.</summary>
public sealed class QueryRetrieveRepository(IOptions<ServerOptions> options)
{
    private readonly string _cs = options.Value.ConnectionString;
    private static string Like(string v) => v.Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]").Replace('*', '%').Replace('?', '_');
    private static string V(DicomDataset d, DicomTag t) => d.GetSingleValueOrDefault(t, "")?.Trim() ?? "";

    public async Task<List<DicomDataset>> FindAsync(DicomQueryRetrieveLevel level, DicomDataset q, string aeTitle)
    {
        var result = new List<DicomDataset>();
        await using var c = new SqlConnection(_cs); await c.OpenAsync();
        await using var cmd = c.CreateCommand();
        var w = new List<string>();
        void P(string cond, string p, object v) { w.Add(cond); cmd.Parameters.AddWithValue(p, v); }
        var study = V(q, DicomTag.StudyInstanceUID); var series = V(q, DicomTag.SeriesInstanceUID);
        string S(SqlDataReader r, string col) => r[col] is DBNull ? "" : r[col].ToString()!;

        if (level == DicomQueryRetrieveLevel.Study)
        {
            if (study != "") P("cc.StudyInstanceUID = @st", "@st", study);
            if (V(q, DicomTag.PatientID) != "") P("bn.PatientId LIKE @pid", "@pid", Like(V(q, DicomTag.PatientID)));
            if (V(q, DicomTag.PatientName) != "") P("bn.HoTenKhongDau LIKE @pn", "@pn", Like(V(q, DicomTag.PatientName).Replace('^', ' ')));
            if (V(q, DicomTag.AccessionNumber) != "") P("cc.AccessionNumber LIKE @acc", "@acc", Like(V(q, DicomTag.AccessionNumber)));
            if (V(q, DicomTag.StudyDescription) != "") P("cc.StudyDescription LIKE @sd", "@sd", Like(V(q, DicomTag.StudyDescription)));
            var mod = V(q, DicomTag.ModalitiesInStudy) is { Length: > 0 } m ? m : V(q, DicomTag.Modality);
            if (mod != "") P("cc.ModalitiesInStudy LIKE @mod", "@mod", "%" + mod + "%");
            var date = V(q, DicomTag.StudyDate);
            if (date.Length >= 8)
            {
                var parts = date.Split('-');
                if (DateTime.TryParseExact(parts[0].Trim(), "yyyyMMdd", null, System.Globalization.DateTimeStyles.None, out var d1))
                {
                    var d2 = d1;
                    if (parts.Length > 1 && DateTime.TryParseExact(parts[1].Trim(), "yyyyMMdd", null, System.Globalization.DateTimeStyles.None, out var t2)) d2 = t2;
                    P("cc.NgayGioChup >= @d1", "@d1", d1); P("cc.NgayGioChup < @d2", "@d2", d2.AddDays(1));
                }
            }
            cmd.CommandText = "SELECT TOP 1000 cc.StudyInstanceUID, cc.AccessionNumber, cc.StudyId, cc.NgayGioChup, cc.StudyDescription, cc.ModalitiesInStudy, cc.SoSeries, cc.SoAnh, " +
                "bn.PatientId, bn.HoTenKhongDau, bn.NgaySinh, bn.GioiTinh FROM CA_CHUP cc JOIN BENH_NHAN bn ON bn.IdBenhNhan = cc.IdBenhNhan WHERE cc.DaXoa = 0" +
                string.Concat(w.Select(x => " AND " + x)) + " ORDER BY cc.NgayGioChup DESC";
            await using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
            {
                var full = S(r, "HoTenKhongDau").Trim(); var sp = full.IndexOf(' ');
                var dt = (DateTime)r["NgayGioChup"];
                result.Add(new DicomDataset
                {
                    { DicomTag.QueryRetrieveLevel, "STUDY" }, { DicomTag.RetrieveAETitle, aeTitle },
                    { DicomTag.PatientName, sp > 0 ? full[..sp] + "^" + full[(sp + 1)..] : full }, { DicomTag.PatientID, S(r, "PatientId") },
                    { DicomTag.PatientBirthDate, r["NgaySinh"] is DateTime bd ? bd.ToString("yyyyMMdd") : "" }, { DicomTag.PatientSex, S(r, "GioiTinh") },
                    { DicomTag.StudyInstanceUID, S(r, "StudyInstanceUID") }, { DicomTag.StudyDate, dt.ToString("yyyyMMdd") }, { DicomTag.StudyTime, dt.ToString("HHmmss") },
                    { DicomTag.AccessionNumber, S(r, "AccessionNumber") }, { DicomTag.StudyID, S(r, "StudyId") }, { DicomTag.StudyDescription, S(r, "StudyDescription") },
                    { DicomTag.ModalitiesInStudy, S(r, "ModalitiesInStudy") },
                    { DicomTag.NumberOfStudyRelatedSeries, S(r, "SoSeries") }, { DicomTag.NumberOfStudyRelatedInstances, S(r, "SoAnh") },
                });
            }
        }
        else if (level == DicomQueryRetrieveLevel.Series)
        {
            if (study == "") return result;
            P("cc.StudyInstanceUID = @st", "@st", study);
            if (series != "") P("s.SeriesInstanceUID = @se", "@se", series);
            if (V(q, DicomTag.Modality) != "") P("s.MaModality = @mod", "@mod", V(q, DicomTag.Modality));
            cmd.CommandText = "SELECT s.SeriesInstanceUID, s.SeriesNumber, s.MaModality, s.SeriesDescription, s.SoAnh, cc.StudyInstanceUID FROM SERIES s JOIN CA_CHUP cc ON cc.IdCaChup = s.IdCaChup WHERE " +
                string.Join(" AND ", w) + " ORDER BY s.SeriesNumber";
            await using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
                result.Add(new DicomDataset
                {
                    { DicomTag.QueryRetrieveLevel, "SERIES" }, { DicomTag.RetrieveAETitle, aeTitle }, { DicomTag.StudyInstanceUID, S(r, "StudyInstanceUID") },
                    { DicomTag.SeriesInstanceUID, S(r, "SeriesInstanceUID") }, { DicomTag.SeriesNumber, S(r, "SeriesNumber") }, { DicomTag.Modality, S(r, "MaModality") },
                    { DicomTag.SeriesDescription, S(r, "SeriesDescription") }, { DicomTag.NumberOfSeriesRelatedInstances, S(r, "SoAnh") },
                });
        }
        else if (level == DicomQueryRetrieveLevel.Image)
        {
            if (study == "" || series == "") return result;
            P("cc.StudyInstanceUID = @st", "@st", study); P("s.SeriesInstanceUID = @se", "@se", series);
            if (V(q, DicomTag.SOPInstanceUID) != "") P("a.SopInstanceUID = @sop", "@sop", V(q, DicomTag.SOPInstanceUID));
            cmd.CommandText = "SELECT a.SopInstanceUID, a.SopClassUID, a.InstanceNumber FROM ANH_DICOM a JOIN SERIES s ON s.IdSeries = a.IdSeries JOIN CA_CHUP cc ON cc.IdCaChup = a.IdCaChup WHERE a.TrangThaiAnh = 1 AND " +
                string.Join(" AND ", w) + " ORDER BY a.InstanceNumber";
            await using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync())
                result.Add(new DicomDataset
                {
                    { DicomTag.QueryRetrieveLevel, "IMAGE" }, { DicomTag.RetrieveAETitle, aeTitle }, { DicomTag.StudyInstanceUID, study }, { DicomTag.SeriesInstanceUID, series },
                    { DicomTag.SOPInstanceUID, S(r, "SopInstanceUID") }, { DicomTag.SOPClassUID, S(r, "SopClassUID") }, { DicomTag.InstanceNumber, S(r, "InstanceNumber") },
                });
        }
        return result;
    }

    /// <summary>Đường dẫn file của ca/series/ảnh để C-MOVE gửi đi (chỉ kho ổ đĩa/SMB, LoaiKho 1 và 2).</summary>
    public async Task<List<string>> ResolveFilesAsync(DicomDataset q)
    {
        var study = V(q, DicomTag.StudyInstanceUID); var series = V(q, DicomTag.SeriesInstanceUID); var sop = V(q, DicomTag.SOPInstanceUID);
        var list = new List<string>();
        if (study == "") return list;
        await using var c = new SqlConnection(_cs); await c.OpenAsync();
        await using var cmd = c.CreateCommand();
        cmd.CommandText = "SELECT k.DuongDanGoc, a.DuongDanTuongDoi FROM ANH_DICOM a JOIN SERIES s ON s.IdSeries = a.IdSeries JOIN CA_CHUP cc ON cc.IdCaChup = a.IdCaChup " +
            "JOIN KHO_LUU_TRU k ON k.IdKho = a.IdKho WHERE a.TrangThaiAnh = 1 AND k.LoaiKho IN (1,2) AND cc.StudyInstanceUID = @st AND (@se = '' OR s.SeriesInstanceUID = @se) AND (@sop = '' OR a.SopInstanceUID = @sop) " +
            "ORDER BY s.SeriesNumber, a.InstanceNumber";
        cmd.Parameters.AddWithValue("@st", study); cmd.Parameters.AddWithValue("@se", series); cmd.Parameters.AddWithValue("@sop", sop);
        await using var r = await cmd.ExecuteReaderAsync();
        while (await r.ReadAsync()) list.Add(Path.Combine(r.GetString(0), r.GetString(1)));
        return list;
    }

    /// <summary>Tìm địa chỉ nơi nhận C-MOVE theo AE Title: DM_THIET_BI trước, rồi DICOM_CHUYEN_TIEP.</summary>
    public async Task<(string Host, int Port)?> ResolveDestinationAsync(string ae)
    {
        await using var c = new SqlConnection(_cs); await c.OpenAsync();
        await using var cmd = c.CreateCommand();
        cmd.CommandText = "SELECT TOP 1 h, p FROM (SELECT IPAddress h, Port p, 1 o FROM DM_THIET_BI WHERE AETitle=@ae AND IPAddress IS NOT NULL AND Port IS NOT NULL AND TrangThai=1 " +
            "UNION ALL SELECT IPAddress, Port, 2 FROM DICOM_CHUYEN_TIEP WHERE AETitle=@ae AND TrangThai=1) x ORDER BY o";
        cmd.Parameters.AddWithValue("@ae", ae);
        await using var r = await cmd.ExecuteReaderAsync();
        return await r.ReadAsync() ? (r.GetString(0), r.GetInt32(1)) : null;
    }
}
