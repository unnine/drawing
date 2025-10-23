package com.canvas.domain.export;

import com.canvas.model.TableData;

public interface DocumentExporter {

    byte[] export(TableData tableData) throws Exception;

}

