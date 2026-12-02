class DrawingsChannel < ApplicationCable::Channel
  def subscribed
    @board = Board.find_by(id: params[:board_id])
    return reject unless @board

    @page = @board.pages.find_by(id: params[:page_id])
    return reject unless @page

    stream_for @page
  end
end
